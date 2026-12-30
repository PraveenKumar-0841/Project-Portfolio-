import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import multer from 'multer'
import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'
import rateLimit from 'express-rate-limit'
import seed from './seed-data.js'
import { answerChat, streamChat } from './chat.js'
import { tailorResume } from './tailor.js'

try { process.loadEnvFile?.() } catch { /* no .env file: fine on Render */ }

const {
  MONGODB_URI,
  ADMIN_USERNAME = 'admin',
  ADMIN_PASSWORD,
  JWT_SECRET,
  CORS_ORIGINS = '',
  PORT = 10000,
} = process.env

if (!MONGODB_URI || !ADMIN_PASSWORD || !JWT_SECRET) {
  console.error('Missing env: MONGODB_URI, ADMIN_PASSWORD and JWT_SECRET are required.')
  process.exit(1)
}

// Sections the admin may edit. Everything else is rejected.
const SECTIONS = Object.keys(seed).filter((k) => k !== 'resume')

// ------------------------------------------------------------------ database
const Content = mongoose.model(
  'Content',
  new mongoose.Schema({ _id: String, value: mongoose.Schema.Types.Mixed }, { timestamps: true, minimize: false }),
)
// Analytics: one small document per day with counters (not one row per visit),
// plus the last 300 chatbot questions. Keeps storage tiny on the free MongoDB tier.
const Stat = mongoose.model('Stat', new mongoose.Schema({ _id: String, views: Number, visitors: Number, paths: mongoose.Schema.Types.Mixed, projects: mongoose.Schema.Types.Mixed, refs: mongoose.Schema.Types.Mixed, devices: mongoose.Schema.Types.Mixed, chats: Number }, { minimize: false }))
const ChatLog = mongoose.model('ChatLog', new mongoose.Schema({ q: String, at: { type: Date, default: Date.now } }))
const day = (d = new Date()) => d.toISOString().slice(0, 10)
const statKey = (s) => String(s || '').slice(0, 80).replace(/[.$]/g, '_') || 'unknown'

let bucket

async function connect() {
  await mongoose.connect(MONGODB_URI)
  bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'files' })
  // Seed any section that does not exist yet (first run, or a newly added section).
  for (const [key, value] of Object.entries(seed)) {
    await Content.updateOne({ _id: key }, { $setOnInsert: { value } }, { upsert: true })
  }
  console.log('MongoDB connected')
}

async function getAll() {
  const docs = await Content.find().lean()
  const out = {}
  for (const d of docs) out[d._id] = d.value
  return out
}

// Delete stored files nothing points at any more (old photos, replaced
// screenshots, old resumes). Files younger than an hour are kept so an
// upload that has not been saved yet is not lost.
async function collectGarbage() {
  try {
    const all = JSON.stringify(await getAll())
    const used = new Set([...all.matchAll(/\/api\/files\/([a-f0-9]{24})/g)].map((m) => m[1]))
    const resume = (await Content.findById('resume').lean())?.value
    if (resume?.pdfFileId) used.add(String(resume.pdfFileId))
    const cutoff = new Date(Date.now() - 60 * 60 * 1000)
    const files = await bucket.find({ uploadDate: { $lt: cutoff } }).toArray()
    for (const f of files) {
      if (!used.has(String(f._id))) await bucket.delete(f._id).catch(() => {})
    }
  } catch (e) {
    console.error('GC failed:', e.message)
  }
}

async function deleteFile(id) {
  if (!id || !mongoose.isValidObjectId(id)) return
  await bucket.delete(new mongoose.Types.ObjectId(String(id))).catch(() => {})
}

function saveBuffer(buffer, filename, contentType) {
  return new Promise((resolve, reject) => {
    const up = bucket.openUploadStream(filename, { metadata: { contentType } })
    Readable.from(buffer).pipe(up).on('error', reject).on('finish', () => resolve(up.id))
  })
}

// ---------------------------------------------------------------------- app
const app = express()
app.set('trust proxy', 1)

const allowed = CORS_ORIGINS.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean)
app.use(
  cors({
    origin(origin, cb) {
      // Allow no-origin requests (UptimeRobot, curl) and the sites in CORS_ORIGINS.
      if (!origin || allowed.includes('*') || allowed.includes(origin)) return cb(null, true)
      cb(null, false)
    },
  }),
)
app.use(express.json({ limit: '3mb' }))

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/|^application\/pdf$/.test(file.mimetype)),
})

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  try {
    jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Not logged in' })
  }
}

const safeEqual = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest()
  const hb = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(ha, hb)
}

// ------------------------------------------------------------------- routes
app.get('/', (_req, res) => res.json({ ok: true, service: 'portfolio-api' }))
app.get('/health', (_req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1, time: Date.now() }))

app.get('/api/portfolio', async (_req, res, next) => {
  try {
    const data = await getAll()
    res.set('Cache-Control', 'no-store')
    res.json(data)
  } catch (e) { next(e) }
})

// Last-edit dates only (no content), for the frontend sitemap's <lastmod>.
app.get('/api/sitemap-meta', async (_req, res, next) => {
  try {
    const docs = await Content.find({}, '_id updatedAt').lean()
    const latest = (ids) => docs.filter((d) => ids.includes(d._id) && d.updatedAt).map((d) => d.updatedAt).sort((a, b) => b - a)[0] || null
    res.set('Cache-Control', 'public, max-age=300')
    res.json({ portfolio: latest(SECTIONS), resume: latest(['resume']) })
  } catch (e) { next(e) }
})

app.post(
  '/api/auth/login',
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false }),
  (req, res) => {
    const { username = '', password = '' } = req.body || {}
    if (safeEqual(username, ADMIN_USERNAME) && safeEqual(password, ADMIN_PASSWORD)) {
      return res.json({ token: jwt.sign({ sub: 'admin' }, JWT_SECRET, { expiresIn: '12h' }) })
    }
    res.status(401).json({ error: 'Wrong username or password' })
  },
)
app.get('/api/auth/me', auth, (_req, res) => res.json({ ok: true }))

app.put('/api/content/:key', auth, async (req, res, next) => {
  try {
    const { key } = req.params
    if (!SECTIONS.includes(key)) return res.status(400).json({ error: 'Unknown section' })
    const value = req.body?.value
    if (value === undefined) return res.status(400).json({ error: 'Missing value' })
    await Content.updateOne({ _id: key }, { $set: { value } }, { upsert: true })
    res.json({ ok: true })
    collectGarbage()
  } catch (e) { next(e) }
})

// Reset one section (or everything) back to the built-in starter content.
app.post('/api/content/:key/reset', auth, async (req, res, next) => {
  try {
    const { key } = req.params
    const keys = key === 'all' ? Object.keys(seed) : [key]
    if (!keys.every((k) => k in seed)) return res.status(400).json({ error: 'Unknown section' })
    for (const k of keys) await Content.updateOne({ _id: k }, { $set: { value: seed[k] } }, { upsert: true })
    res.json({ ok: true })
  } catch (e) { next(e) }
})

app.post('/api/files', auth, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Only images or PDFs up to 10 MB' })
    const id = await saveBuffer(req.file.buffer, req.file.originalname, req.file.mimetype)
    res.json({ id: String(id), url: `/api/files/${id}` })
  } catch (e) { next(e) }
})

app.delete('/api/files/:id', auth, async (req, res) => {
  await deleteFile(req.params.id)
  res.json({ ok: true })
})

async function streamFile(id, res, { download } = {}) {
  if (!mongoose.isValidObjectId(id)) return res.status(404).end()
  const _id = new mongoose.Types.ObjectId(String(id))
  const [file] = await bucket.find({ _id }).toArray()
  if (!file) return res.status(404).end()
  res.set('Content-Type', file.metadata?.contentType || 'application/octet-stream')
  res.set('Content-Length', String(file.length))
  res.set('Cache-Control', 'public, max-age=31536000, immutable')
  res.set('Cross-Origin-Resource-Policy', 'cross-origin')
  if (download) res.set('Content-Disposition', `inline; filename="${download}"`)
  bucket.openDownloadStream(_id).on('error', () => res.end()).pipe(res)
}

app.get('/api/files/:id', async (req, res, next) => {
  try { await streamFile(req.params.id, res) } catch (e) { next(e) }
})

// ------------------------------------------------------------------- resume
async function getResume() {
  return (await Content.findById('resume').lean())?.value || { ...seed.resume }
}
async function setResume(patch) {
  const value = { ...(await getResume()), ...patch }
  await Content.updateOne({ _id: 'resume' }, { $set: { value } }, { upsert: true })
  return value
}

// Save mode and/or the edited resume document.
app.put('/api/resume', auth, async (req, res, next) => {
  try {
    const patch = {}
    if (['generated', 'custom', 'pdf'].includes(req.body?.mode)) patch.mode = req.body.mode
    if (typeof req.body?.html === 'string') patch.html = req.body.html
    res.json(await setResume(patch))
  } catch (e) { next(e) }
})

// Upload a new resume PDF: the previous one is deleted from storage.
app.post('/api/resume/pdf', auth, upload.single('file'), async (req, res, next) => {
  try {
    if (req.file?.mimetype !== 'application/pdf') return res.status(400).json({ error: 'Please upload a PDF' })
    const old = await getResume()
    const id = await saveBuffer(req.file.buffer, req.file.originalname, 'application/pdf')
    const value = await setResume({ pdfFileId: String(id), pdfName: req.file.originalname, mode: 'pdf' })
    if (old.pdfFileId) await deleteFile(old.pdfFileId)
    res.json(value)
  } catch (e) { next(e) }
})

app.delete('/api/resume/pdf', auth, async (_req, res, next) => {
  try {
    const old = await getResume()
    await deleteFile(old.pdfFileId)
    res.json(await setResume({ pdfFileId: '', pdfName: '', mode: old.mode === 'pdf' ? 'generated' : old.mode }))
  } catch (e) { next(e) }
})

app.get('/api/resume/download', async (_req, res, next) => {
  try {
    const r = await getResume()
    if (!r.pdfFileId) return res.status(404).json({ error: 'No PDF uploaded' })
    await streamFile(r.pdfFileId, res, { download: 'Praveen_Kumar_S_Resume.pdf' })
  } catch (e) { next(e) }
})

// --------------------------------------------------------------------- chat
const chatLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: Number(process.env.CHAT_RATE_PER_MIN || 20),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'You are sending messages quickly. Please wait a few seconds.' },
})

// ------------------------------------------------------------ resume tailoring
// Admin only. Job descriptions, extracted text and tailored resumes are kept in
// memory for the length of the request and never written to the database.
const jdUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } })
const tailorLimit = rateLimit({ windowMs: 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false })

async function textFromFile(file) {
  const name = (file.originalname || '').toLowerCase()
  const type = file.mimetype || ''
  if (type === 'application/pdf' || name.endsWith('.pdf')) {
    const { getDocumentProxy, extractText } = await import('unpdf')
    const pdf = await getDocumentProxy(new Uint8Array(file.buffer))
    const { text } = await extractText(pdf, { mergePages: true })
    return Array.isArray(text) ? text.join('\n') : String(text || '')
  }
  if (name.endsWith('.docx') || type.includes('officedocument.wordprocessingml')) {
    const mammoth = (await import('mammoth')).default
    const { value } = await mammoth.extractRawText({ buffer: file.buffer })
    return value
  }
  if (name.endsWith('.doc') || type === 'application/msword') {
    const e = new Error('Old .doc files are not supported. Save it as .docx or PDF in Word, or paste the text.'); e.status = 400; throw e
  }
  if (/^text\//.test(type) || /\.(txt|md|rtf|html?)$/.test(name)) {
    return file.buffer.toString('utf8').replace(/<[^>]+>/g, ' ').replace(/\{\\[^}]*\}|\\[a-z]+\d* ?/gi, ' ')
  }
  const e = new Error('Unsupported file. Use PDF, Word (.docx), text, or an image.'); e.status = 400; throw e
}

app.post('/api/tailor/extract', auth, tailorLimit, jdUpload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file' })
    const text = (await textFromFile(req.file)).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
    req.file.buffer = null
    res.set('Cache-Control', 'no-store')
    res.json({ text, scanned: !text })
  } catch (e) { next(e) }
})

app.post('/api/tailor', auth, tailorLimit, async (req, res, next) => {
  try {
    const jd = String(req.body?.jd || '').trim()
    if (jd.length < 80) return res.status(400).json({ error: 'The job description is too short. Paste the full posting.' })
    const result = await tailorResume(await getAll(), jd)
    res.set('Cache-Control', 'no-store')
    res.json(result)
  } catch (e) { next(e) }
})

// ------------------------------------------------------------ analytics
const trackLimit = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false })
app.post('/api/track', trackLimit, express.text({ type: '*/*', limit: '2kb' }), async (req, res) => {
  res.status(204).end() // reply first; counting never slows the visitor
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    if (/bot|crawl|spider|slurp|preview|headless/i.test(req.get('user-agent') || '')) return
    const inc = {}
    if (b.type === 'view') {
      inc.views = 1
      if (b.new) inc.visitors = 1
      inc[`paths.${statKey(b.path)}`] = 1
      let ref = 'direct'
      try { if (b.ref) ref = new URL(b.ref).hostname.replace(/^www\./, '') } catch {}
      if (b.new) inc[`refs.${statKey(ref)}`] = 1
      if (b.new) inc[`devices.${/mobile/i.test(req.get('user-agent') || '') ? 'mobile' : 'desktop'}`] = 1
    } else if (b.type === 'project' && b.slug) {
      inc[`projects.${statKey(b.slug)}`] = 1
    } else return
    await Stat.updateOne({ _id: day() }, { $inc: inc }, { upsert: true })
  } catch { /* ignore malformed beacons */ }
})

app.get('/api/stats', auth, async (req, res, next) => {
  try {
    const days = Math.min(365, Math.max(7, Number(req.query.days) || 30))
    const since = day(new Date(Date.now() - (days - 1) * 864e5))
    const [rows, chats] = await Promise.all([
      Stat.find({ _id: { $gte: since } }).lean(),
      ChatLog.find({}).sort({ at: -1 }).limit(100).lean(),
    ])
    const series = []
    const sum = (field) => {
      const out = {}
      for (const r of rows) for (const [k, v] of Object.entries(r[field] || {})) out[k] = (out[k] || 0) + v
      return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 12)
    }
    for (let i = days - 1; i >= 0; i--) {
      const k = day(new Date(Date.now() - i * 864e5))
      const r = rows.find((x) => x._id === k) || {}
      series.push({ day: k, views: r.views || 0, visitors: r.visitors || 0, chats: r.chats || 0, opens: Object.values(r.projects || {}).reduce((a, b) => a + b, 0) })
    }
    res.set('Cache-Control', 'no-store')
    res.json({
      days, series,
      totals: series.reduce((a, d) => ({ views: a.views + d.views, visitors: a.visitors + d.visitors, chats: a.chats + d.chats, opens: a.opens + d.opens }), { views: 0, visitors: 0, chats: 0, opens: 0 }),
      pages: sum('paths'), projects: sum('projects'), refs: sum('refs'), devices: sum('devices'),
      questions: chats.map((c) => ({ q: c.q, at: c.at })),
    })
  } catch (e) { next(e) }
})

async function logQuestion(q) {
  try {
    await Promise.all([ChatLog.create({ q: String(q).slice(0, 300) }), Stat.updateOne({ _id: day() }, { $inc: { chats: 1 } }, { upsert: true })])
    const extra = await ChatLog.countDocuments()
    if (extra > 300) {
      const old = await ChatLog.find({}, '_id').sort({ at: 1 }).limit(extra - 300).lean()
      await ChatLog.deleteMany({ _id: { $in: old.map((o) => o._id) } })
    }
  } catch { /* stats are best-effort */ }
}

app.post('/api/chat', chatLimit, async (req, res, next) => {
  try {
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : []
    const clean = messages
      .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
      .slice(-16)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }))
    if (!clean.length || clean.at(-1).role !== 'user') return res.status(400).json({ error: 'Send a question' })
    logQuestion(clean.at(-1).content)
    const data = await getAll()

    if (!req.body?.stream) return res.json(await answerChat(clean, data))

    // Stream plain text as it is generated (like ChatGPT).
    res.status(200)
    res.set({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'X-Accel-Buffering': 'no' })
    res.flushHeaders?.()
    const ctrl = new AbortController()
    res.on('close', () => { if (!res.writableEnded) ctrl.abort() })
    await streamChat(clean, data, (t) => res.write(t), ctrl.signal)
    res.end()
  } catch (e) {
    if (res.headersSent) return res.end()
    next(e)
  }
})

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(err.status || 500).json({ error: err.message || 'Server error' })
})

connect()
  .then(() => {
    app.listen(PORT, () => console.log(`API listening on ${PORT}`))
    setInterval(collectGarbage, 6 * 60 * 60 * 1000)
  })
  .catch((e) => {
    console.error('Startup failed:', e)
    process.exit(1)
  })
