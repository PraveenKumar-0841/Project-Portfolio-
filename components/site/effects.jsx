'use client'

import { Children, Fragment, useEffect, useRef, useState } from 'react'
import {
  motion, animate, useInView, useScroll, useSpring, useTransform, useReducedMotion,
} from 'framer-motion'
import { alpha } from '@/lib/theme'

/* Shared motion toolkit for the public site. Everything here is cheap
   (transform/opacity only) and respects prefers-reduced-motion. */

export const EASE = [0.16, 1, 0.3, 1]

/** True when the device has a precise pointer (mouse / trackpad). */
export function useFinePointer() {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(pointer: fine)')
    const update = () => setFine(mq.matches)
    update()
    if (mq.addEventListener) mq.addEventListener('change', update)
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', update) }
  }, [])
  return fine
}

/** Thin gradient bar at the very top that fills as you scroll. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 })
  return (
    <motion.div
      aria-hidden
      style={{ scaleX, transformOrigin: '0%' }}
      className="fixed top-0 left-0 right-0 h-[3px] z-[60] bg-gradient-to-r from-red-600 via-red-500 to-zinc-500 shadow-[0_0_12px_rgba(220,38,38,0.45)]"
    />
  )
}

/** Soft light that follows the mouse across the whole page (desktop only). */
export function CursorGlow() {
  const ref = useRef(null)
  useEffect(() => {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return
    const el = ref.current
    let raf
    const move = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        if (el) {
          el.style.opacity = '1'
          el.style.transform = `translate3d(${e.clientX - 300}px, ${e.clientY - 300}px, 0)`
        }
      })
    }
    const hide = () => { if (el) el.style.opacity = '0' }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', hide)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', hide)
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-0 hidden md:block w-[600px] h-[600px] rounded-full opacity-0 transition-opacity duration-500"
      style={{ background: 'radial-gradient(circle, rgba(220,38,38,0.07), rgba(185,28,28,0.04) 35%, rgba(24,24,27,0.025) 50%, transparent 70%)', willChange: 'transform' }}
    />
  )
}

/**
 * Hero background: a printed-circuit board (right-angle copper traces with vias)
 * that carries glowing current pulses, overlaid with a small neural network whose
 * neurons fire in waves. Traces near the pointer energise. Pauses offscreen;
 * static frame under prefers-reduced-motion.
 */
export function ParticleField() {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0, h = 0, raf = 0, running = false, visible = true, t = 0
    let traces = [], pulses = [], layers = [], edges = []
    const mouse = { x: -999, y: -999 }
    const G = 28 // routing grid

    const build = () => {
      const cols = Math.ceil(w / G), rows = Math.ceil(h / G)
      const nTr = w < 768 ? 16 : 34
      traces = []
      for (let k = 0; k < nTr; k++) {
        let x = Math.floor(Math.random() * cols) * G, y = Math.floor(Math.random() * rows) * G
        const pts = [{ x, y }]
        let dir = Math.floor(Math.random() * 4)
        const segs = 3 + Math.floor(Math.random() * 4)
        for (let s = 0; s < segs; s++) {
          const len = (2 + Math.floor(Math.random() * 6)) * G
          const diag = Math.random() < 0.3
          const dx = [1, 0, -1, 0][dir], dy = [0, 1, 0, -1][dir]
          if (diag) { x += (dx || (Math.random() < 0.5 ? 1 : -1)) * len * 0.5; y += (dy || (Math.random() < 0.5 ? 1 : -1)) * len * 0.5 }
          else { x += dx * len; y += dy * len }
          pts.push({ x, y })
          dir = (dir + (Math.random() < 0.5 ? 1 : 3)) % 4
        }
        let L = 0
        const lens = [0]
        for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); lens.push(L) }
        traces.push({ pts, lens, L, heat: 0 })
      }
      pulses = traces.map((tr, i) => ({ tr: i, s: Math.random() * tr.L, v: 0.8 + Math.random() * 1.6 }))
      // Neural network: 4 layers, placed on the right half on desktop.
      const sizes = w < 768 ? [3, 4, 4, 2] : [4, 6, 6, 3]
      const x0 = w < 768 ? w * 0.1 : w * 0.52, x1 = w < 768 ? w * 0.9 : w * 0.95
      layers = sizes.map((n, li) => Array.from({ length: n }, (_, ni) => ({
        x: x0 + (x1 - x0) * (li / (sizes.length - 1)),
        y: h * 0.18 + (h * 0.64) * ((ni + 0.5) / n),
        a: 0,
      })))
      edges = []
      for (let li = 0; li < layers.length - 1; li++)
        for (const a of layers[li]) for (const b of layers[li + 1]) edges.push({ a, b, li, w: Math.random() })
    }
    const resize = () => {
      w = canvas.offsetWidth; h = canvas.offsetHeight
      canvas.width = w * dpr; canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      build()
    }
    resize()

    const at = (tr, s) => {
      for (let i = 1; i < tr.pts.length; i++) {
        if (s <= tr.lens[i]) {
          const f = (s - tr.lens[i - 1]) / (tr.lens[i] - tr.lens[i - 1] || 1)
          return { x: tr.pts[i - 1].x + (tr.pts[i].x - tr.pts[i - 1].x) * f, y: tr.pts[i - 1].y + (tr.pts[i].y - tr.pts[i - 1].y) * f }
        }
      }
      return tr.pts[tr.pts.length - 1]
    }

    const draw = () => {
      t += 1
      ctx.clearRect(0, 0, w, h)
      // copper traces
      for (const tr of traces) {
        const near = tr.pts.some((p) => Math.hypot(p.x - mouse.x, p.y - mouse.y) < 140)
        tr.heat += ((near ? 1 : 0) - tr.heat) * 0.08
        ctx.lineWidth = 1.2
        ctx.strokeStyle = `rgba(63,63,70,${0.16 + tr.heat * 0.2})`
        ctx.beginPath()
        tr.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
        ctx.stroke()
        if (tr.heat > 0.02) {
          ctx.strokeStyle = `rgba(220,38,38,${0.35 * tr.heat})`
          ctx.lineWidth = 1.6
          ctx.stroke()
        }
        for (const p of [tr.pts[0], tr.pts[tr.pts.length - 1]]) {
          ctx.fillStyle = '#F4F4F5'
          ctx.strokeStyle = `rgba(63,63,70,${0.35 + tr.heat * 0.3})`
          ctx.lineWidth = 1.2
          ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        }
      }
      // current pulses
      for (const p of pulses) {
        const tr = traces[p.tr]
        if (!reduce) { p.s += p.v * (1 + tr.heat * 2); if (p.s > tr.L) p.s = 0 }
        const q = at(tr, p.s)
        const tail = at(tr, Math.max(0, p.s - 26))
        const g = ctx.createLinearGradient(tail.x, tail.y, q.x, q.y)
        g.addColorStop(0, 'rgba(220,38,38,0)'); g.addColorStop(1, 'rgba(220,38,38,0.85)')
        ctx.strokeStyle = g; ctx.lineWidth = 2.2
        ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(q.x, q.y); ctx.stroke()
        ctx.fillStyle = 'rgba(239,68,68,0.95)'
        ctx.shadowColor = 'rgba(220,38,38,0.8)'; ctx.shadowBlur = 8
        ctx.beginPath(); ctx.arc(q.x, q.y, 2.2, 0, Math.PI * 2); ctx.fill()
        ctx.shadowBlur = 0
      }
      // neural network: a wave of activation sweeps through the layers
      const wave = (t * 0.012) % (layers.length + 1.5)
      layers.forEach((layer, li) => {
        const act = Math.max(0, 1 - Math.abs(wave - li) * 1.4)
        for (const n of layer) n.a = act
      })
      for (const e of edges) {
        const a = Math.max(e.a.a, e.b.a) * (0.4 + e.w * 0.6)
        ctx.strokeStyle = a > 0.05 ? `rgba(220,38,38,${0.08 + a * 0.32})` : 'rgba(63,63,70,0.08)'
        ctx.lineWidth = 0.7
        ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke()
        if (!reduce && e.a.a > 0.3) {
          const f = (wave - e.li) % 1
          if (f > 0 && f < 1 && e.w > 0.55) {
            ctx.fillStyle = 'rgba(220,38,38,0.7)'
            ctx.beginPath(); ctx.arc(e.a.x + (e.b.x - e.a.x) * f, e.a.y + (e.b.y - e.a.y) * f, 1.6, 0, Math.PI * 2); ctx.fill()
          }
        }
      }
      for (const layer of layers) for (const n of layer) {
        ctx.fillStyle = '#FFFFFF'
        ctx.strokeStyle = n.a > 0.05 ? `rgba(220,38,38,${0.45 + n.a * 0.55})` : 'rgba(63,63,70,0.3)'
        ctx.lineWidth = 1.4
        if (n.a > 0.05) { ctx.shadowColor = 'rgba(220,38,38,0.6)'; ctx.shadowBlur = 12 * n.a }
        ctx.beginPath(); ctx.arc(n.x, n.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
        ctx.shadowBlur = 0
        if (n.a > 0.05) {
          ctx.fillStyle = `rgba(220,38,38,${n.a})`
          ctx.beginPath(); ctx.arc(n.x, n.y, 2, 0, Math.PI * 2); ctx.fill()
        }
      }
    }
    const loop = () => {
      if (!running) return
      draw()
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || reduce) return
      running = true
      raf = requestAnimationFrame(loop)
    }
    const stop = () => { running = false; cancelAnimationFrame(raf) }
    const sync = () => { if (visible && !document.hidden) start(); else stop() }
    const onMove = (e) => {
      const r = canvas.getBoundingClientRect()
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top
    }
    const onResize = () => { resize(); if (reduce) draw() }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() })
    io.observe(canvas)
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', sync)
    if (reduce) draw(); else sync()
    return () => {
      stop(); io.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [reduce])
  return <canvas ref={ref} aria-hidden className="absolute inset-0 w-full h-full opacity-90" />
}

/** Fades and lifts its children in when they scroll into view (once). */
export function Reveal({ children, delay = 0, y = 24, x = 0, className = '', as = 'div', ...rest }) {
  const reduce = useReducedMotion()
  const M = motion[as] || motion.div
  return (
    <M
      initial={reduce ? { opacity: 0 } : { opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: reduce ? 0.3 : 0.7, delay: reduce ? 0 : delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </M>
  )
}

/** Container that reveals its <StaggerItem> children one after another. */
export function Stagger({ children, className = '', delay = 0, gap = 0.08, as = 'div', ...rest }) {
  const reduce = useReducedMotion()
  const M = motion[as] || motion.div
  return (
    <M
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-60px' }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: reduce ? 0 : gap, delayChildren: reduce ? 0 : delay } },
      }}
      className={className}
      {...rest}
    >
      {children}
    </M>
  )
}

/** One item inside <Stagger>. */
export function StaggerItem({ children, className = '', y = 22, as = 'div', ...rest }) {
  const reduce = useReducedMotion()
  const M = motion[as] || motion.div
  return (
    <M
      variants={{
        hidden: reduce ? { opacity: 0 } : { opacity: 0, y, scale: 0.98 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: reduce ? 0.3 : 0.6, ease: EASE } },
      }}
      className={className}
      {...rest}
    >
      {children}
    </M>
  )
}

const wordVariants = {
  hidden: { y: '110%', opacity: 0 },
  show: { y: '0%', opacity: 1, transition: { duration: 0.75, ease: EASE } },
}

function Words({ text, gradient }) {
  if (typeof text !== 'string') {
    return <span className={gradient ? 'text-gradient' : undefined}>{text}</span>
  }
  const words = text.split(/\s+/).filter(Boolean)
  return words.map((w, i) => (
    <Fragment key={i}>
      <span className="inline-block max-w-full overflow-hidden align-bottom pb-[0.12em] -mb-[0.12em]">
        <motion.span variants={wordVariants} className={`inline-block ${gradient ? 'text-gradient' : ''}`}>
          {w}
        </motion.span>
      </span>
      {i < words.length - 1 ? ' ' : null}
    </Fragment>
  ))
}

/**
 * Section title: eyebrow pill, big heading whose `highlight` words get the
 * animated gradient, optional subtitle. Words slide up on scroll.
 * `accent` and `sub` are accepted as aliases of `highlight` / `subtitle`.
 */
export function SectionHeading({
  eyebrow, title, highlight, subtitle, align = 'left', accent, sub, className = '',
}) {
  const reduce = useReducedMotion()
  const hl = highlight ?? accent
  const subText = subtitle ?? sub
  const center = align === 'center'
  const hasTitle = title !== undefined && title !== null && title !== ''
  const hasHl = hl !== undefined && hl !== null && hl !== ''
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-60px' }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.06 } } }}
      className={`mb-10 md:mb-14 ${center ? 'text-center flex flex-col items-center' : ''} ${className}`}
    >
      {eyebrow && (
        <motion.div
          variants={{
            hidden: { opacity: 0, y: reduce ? 0 : 10 },
            show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
          }}
          className="inline-flex items-center gap-2 mb-4 px-3 py-1 rounded-full border border-red-100 bg-white/70 backdrop-blur-sm shadow-[0_1px_2px_rgba(9,9,11,0.04)] text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-red-600"
        >
          <span aria-hidden className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-gradient-to-r from-red-500 to-zinc-500 opacity-60 animate-ping" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gradient-to-r from-red-600 to-zinc-500" />
          </span>
          {typeof eyebrow === 'string' ? <ScrambleText text={eyebrow} /> : eyebrow}
        </motion.div>
      )}
      <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.08] text-zinc-900 text-balance break-words">
        {reduce ? (
          <>
            {title}{hasTitle && hasHl ? ' ' : null}{hasHl && <span className="text-gradient">{hl}</span>}
          </>
        ) : (
          <>
            {hasTitle && <Words text={title} />}
            {hasTitle && hasHl ? ' ' : null}
            {hasHl && <Words text={hl} gradient />}
          </>
        )}
      </h2>
      <motion.div
        aria-hidden
        variants={{
          hidden: { scaleX: 0, opacity: 0 },
          show: { scaleX: 1, opacity: 1, transition: { duration: 0.8, delay: reduce ? 0 : 0.25, ease: EASE } },
        }}
        className={`mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-red-600 via-red-500 to-zinc-500 ${center ? 'origin-center' : 'origin-left'}`}
      />
      {subText && (
        <motion.p
          variants={{
            hidden: { opacity: 0, y: reduce ? 0 : 12 },
            show: { opacity: 1, y: 0, transition: { duration: 0.6, delay: reduce ? 0 : 0.2, ease: EASE } },
          }}
          className={`mt-4 text-zinc-500 max-w-2xl text-sm sm:text-base leading-relaxed ${center ? 'mx-auto' : ''}`}
        >
          {subText}
        </motion.p>
      )}
    </motion.div>
  )
}

/** Card that tilts toward the pointer, with a spotlight + glowing border under it. Flat on touch screens. */
export function TiltCard({ children, color = '#DC2626', className = '', style, onClick, max = 7, ...rest }) {
  const ref = useRef(null)
  const raf = useRef(0)
  const fine = useFinePointer()
  const reduce = useReducedMotion()
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const onMove = (e) => {
    if (!fine || e.pointerType === 'touch') return
    const el = ref.current
    if (!el) return
    const { clientX, clientY } = e
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return
      const px = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
      const py = Math.min(1, Math.max(0, (clientY - r.top) / r.height))
      el.style.setProperty('--mx', `${px * 100}%`)
      el.style.setProperty('--my', `${py * 100}%`)
      if (!reduce) {
        el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateY(-4px)`
      }
    })
  }
  const onLeave = () => {
    cancelAnimationFrame(raf.current)
    if (ref.current) ref.current.style.transform = ''
  }
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onClick}
      className={`tilt-card group relative rounded-2xl ${className}`}
      style={{ '--accent': color, '--accent-soft': alpha(color, 0.14), '--accent-line': alpha(color, 0.35), ...style }}
      {...rest}
    >
      <div aria-hidden className="tilt-glow pointer-events-none absolute inset-0 rounded-[inherit]" />
      <div aria-hidden className="tilt-ring pointer-events-none absolute -inset-px rounded-[inherit]" />
      {children}
    </div>
  )
}

const NUM_RE = /^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?$/

/** Counts up to a number when it scrolls into view; renders non-numbers as-is. */
export function Counter({ value, suffix = '', duration = 1.6 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reduce = useReducedMotion()
  const str = String(value ?? '').trim()
  const m = NUM_RE.exec(str)
  const isNum = !!m
  const grouped = isNum && m[1].includes(',')
  const decimals = isNum && m[2] ? m[2].length - 1 : 0
  const num = isNum ? parseFloat(str.replace(/,/g, '')) : 0
  const fmt = (v) => (grouped
    ? v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : v.toFixed(decimals))
  const [cur, setCur] = useState(isNum ? fmt(0) : str)
  useEffect(() => {
    if (!isNum) { setCur(str); return }
    if (reduce) { setCur(fmt(num)); return }
    if (!inView) return
    const controls = animate(0, num, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setCur(fmt(v)),
      onComplete: () => setCur(fmt(num)),
    })
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, isNum, num, str, decimals, grouped, reduce, duration])
  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden>{cur}{suffix}</span>
      <span className="sr-only">{str}{suffix}</span>
    </span>
  )
}

/** Cycles through phrases with a typing effect (static first phrase on reduced motion). */
export function Typewriter({ words = [] }) {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [del, setDel] = useState(false)
  useEffect(() => {
    if (!words.length || reduce) return
    const word = words[i % words.length] || ''
    let hold
    const t = setTimeout(() => {
      if (!del) {
        const next = word.slice(0, text.length + 1)
        setText(next)
        if (next === word) hold = setTimeout(() => setDel(true), 1400)
      } else {
        const next = word.slice(0, text.length - 1)
        setText(next)
        if (!next) { setDel(false); setI((v) => v + 1) }
      }
    }, del ? 35 : 70)
    return () => { clearTimeout(t); clearTimeout(hold) }
  }, [text, del, i, words, reduce])
  if (reduce) return <span>{words[0] || ''}</span>
  return (
    <span>
      {text}
      <span aria-hidden className="inline-block w-[2px] h-[1em] align-[-0.12em] ml-0.5 bg-red-500 animate-pulse" />
    </span>
  )
}

/** Wrapper that drifts toward the pointer and springs back (mouse only). */
export function Magnetic({ children, strength = 0.25, className = '' }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const x = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 })
  const y = useSpring(0, { stiffness: 220, damping: 16, mass: 0.4 })
  const onMove = (e) => {
    if (reduce || e.pointerType !== 'mouse') return
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  const onLeave = () => { x.set(0); y.set(0) }
  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ x, y }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  )
}

/** Animated soft gradient blobs for a section background. Parent must be `relative`. */
export function Aurora({ className = '', colors }) {
  const ref = useRef(null)
  const [active, setActive] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') { setActive(true); return }
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '120px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const list = Array.isArray(colors) ? colors : []
  const c1 = list[0] || '#DC2626'
  const c2 = list[1] || '#B91C1C'
  const c3 = list[2] || '#27272A'
  return (
    <div
      ref={ref}
      aria-hidden
      data-active={active ? 'true' : 'false'}
      className={`aurora pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div className="aurora-blob aurora-blob-1" style={{ background: `radial-gradient(circle at center, ${alpha(c1, 0.22)}, ${alpha(c1, 0)} 65%)` }} />
      <div className="aurora-blob aurora-blob-2" style={{ background: `radial-gradient(circle at center, ${alpha(c2, 0.18)}, ${alpha(c2, 0)} 65%)` }} />
      <div className="aurora-blob aurora-blob-3" style={{ background: `radial-gradient(circle at center, ${alpha(c3, 0.18)}, ${alpha(c3, 0)} 65%)` }} />
    </div>
  )
}

/** Infinite horizontal scroller with faded edges; pauses on hover. `speed` = seconds per loop. */
export function Marquee({ children, speed = 40, reverse = false, className = '', gap = '2.5rem', pauseOnHover = true }) {
  const items = Children.toArray(children)
  if (!items.length) return null
  const groupStyle = { gap, paddingRight: gap }
  return (
    <div className={`marquee ${pauseOnHover ? 'marquee-pause' : ''} ${className}`}>
      <div className={`marquee-track ${reverse ? 'marquee-reverse' : ''}`} style={{ animationDuration: `${speed}s` }}>
        <div className="marquee-group" style={groupStyle}>{items}</div>
        <div className="marquee-group" style={groupStyle} aria-hidden>{items}</div>
      </div>
    </div>
  )
}

/** Moves its children slower/faster than the page scroll. */
export function Parallax({ children, offset = 40, className = '' }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset])
  return (
    <motion.div ref={ref} style={reduce ? undefined : { y }} className={`relative ${className}`}>
      {children}
    </motion.div>
  )
}

/** Vertical timeline rail that draws itself as you scroll. Position it with className (absolute). */
export function ScrollLine({ className = '', style }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 55%'] })
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 25, restDelta: 0.001 })
  return (
    <div
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute w-[2px] rounded-full bg-zinc-200/80 overflow-hidden ${className}`}
      style={style}
    >
      <motion.div
        className="absolute inset-0 origin-top rounded-full bg-gradient-to-b from-red-600 via-red-500 to-zinc-500"
        style={{ scaleY: reduce ? 1 : scaleY }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ extras */

/** Fixed, page-wide animated backdrop: drifting colour blobs + faint dot grid. */
export function PageBackdrop() {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const y1 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -220])
  const y2 = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 260])
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div style={{ y: y1 }} className="absolute -top-40 -left-32 h-[34rem] w-[34rem] rounded-full bg-red-200/30 blur-[110px] backdrop-blob" />
      <motion.div style={{ y: y2 }} className="absolute top-1/3 -right-40 h-[30rem] w-[30rem] rounded-full bg-zinc-300/35 blur-[110px] backdrop-blob [animation-delay:-6s]" />
      <motion.div style={{ y: y1 }} className="absolute bottom-[-12rem] left-1/4 h-[28rem] w-[28rem] rounded-full bg-zinc-300/20 blur-[110px] backdrop-blob [animation-delay:-12s]" />
      <div className="absolute inset-0 circuit-bg opacity-[0.5] fade-mask-y" />
    </div>
  )
}

/** Floating back-to-top button whose ring fills with scroll progress. */
export function BackToTop() {
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 })
  const [show, setShow] = useState(false)
  useEffect(() => scrollYProgress.on('change', (v) => setShow(v > 0.12)), [scrollYProgress])
  return (
    <motion.button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      initial={false}
      animate={{ opacity: show ? 1 : 0, scale: show ? 1 : 0.6, pointerEvents: show ? 'auto' : 'none' }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.9 }}
      className="fixed bottom-6 left-6 z-40 grid h-12 w-12 place-items-center rounded-full bg-white/85 backdrop-blur shadow-lg shadow-red-500/15 border border-zinc-200/70 text-red-600"
    >
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(239,68,68,0.15)" strokeWidth="3" />
        <motion.circle cx="24" cy="24" r="21" fill="none" stroke="url(#btt)" strokeWidth="3" strokeLinecap="round" style={{ pathLength: progress }} />
        <defs><linearGradient id="btt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#DC2626" /><stop offset="1" stopColor="#27272A" /></linearGradient></defs>
      </svg>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5 12l7-7 7 7" /></svg>
    </motion.button>
  )
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+'
/** Text that "decodes" from random glyphs when scrolled into view. */
export function ScrambleText({ text = '', className = '', duration = 900 }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reduce = useReducedMotion()
  const [out, setOut] = useState(String(text))
  useEffect(() => {
    const target = String(text)
    if (!inView || reduce) { setOut(target); return }
    let raf
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const reveal = Math.floor(t * target.length)
      let s = ''
      for (let i = 0; i < target.length; i++) {
        const ch = target[i]
        s += i < reveal || ch === ' ' ? ch : GLYPHS[(i * 7 + Math.floor(now / 45)) % GLYPHS.length]
      }
      setOut(s)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduce, text, duration])
  return <span ref={ref} className={className} aria-label={String(text)}><span aria-hidden>{out}</span></span>
}

/** Live clock for a timezone (defaults to India). Renders after mount to avoid hydration mismatch. */
export function LiveClock({ timeZone = 'Asia/Kolkata', className = '' }) {
  const [now, setNow] = useState(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 1000 * 15)
    return () => clearInterval(id)
  }, [])
  if (!now) return null
  let label = ''
  try { label = now.toLocaleTimeString('en-IN', { timeZone, hour: '2-digit', minute: '2-digit' }) } catch { return null }
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="relative flex h-2 w-2" aria-hidden>
        <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-70 animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
      </span>
      {label} local time
    </span>
  )
}
