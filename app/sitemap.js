import { SITE_URL, SERVER_API_URL } from '@/lib/site'

// Rebuilt at most once an hour so edits made in /admin show up without a redeploy.
export const revalidate = 3600

// Only real routes exist here: projects, experience and recognitions are sections of
// the homepage (no pages of their own), so they are covered by "/".

const validDate = (d) => {
  const t = d ? new Date(d) : null
  return t && !isNaN(t) ? t : undefined
}
const newest = (...dates) => dates.filter(Boolean).sort((a, b) => b - a)[0]

/** GET JSON from the backend. Never throws: an API outage just yields null. */
async function getJson(path) {
  if (!SERVER_API_URL) return null
  try {
    const r = await fetch(`${SERVER_API_URL}${path}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) })
    return r.ok ? await r.json() : null
  } catch {
    return null
  }
}

export default async function sitemap() {
  const meta = await getJson('/api/sitemap-meta')
  const portfolio = validDate(meta?.portfolio)
  const resume = validDate(meta?.resume)
  return [
    { url: `${SITE_URL}/`, lastModified: portfolio },
    { url: `${SITE_URL}/resume`, lastModified: newest(resume, portfolio) }, // built from portfolio data
  ]
}
