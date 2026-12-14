'use client'

/* Circuit rail fixed to the right edge (tablet and up). A copper bus runs down
   through a resistor, a capacitor and an AI chip. As you scroll, a red signal
   travels along the bus (and back when you scroll up), components light up when
   the signal reaches them, and an oscilloscope waveform at the bottom shifts
   phase. Respects prefers-reduced-motion; hidden on phones. */

import { motion, useScroll, useTransform, useSpring, useReducedMotion } from 'framer-motion'

// Bus route (x, y). Right-angle jogs like a PCB trace.
const PTS = [
  [28, 6], [28, 52], [14, 66], [14, 120], [28, 134], [28, 176], [42, 190], [42, 236], [28, 250], [28, 330],
]
const LENS = PTS.reduce((acc, p, i) => {
  if (i) acc.push(acc[i - 1] + Math.hypot(p[0] - PTS[i - 1][0], p[1] - PTS[i - 1][1]))
  return acc
}, [0])
const TOTAL = LENS[LENS.length - 1]
const D = PTS.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ')

function pointAt(f) {
  const s = Math.max(0, Math.min(1, f)) * TOTAL
  for (let i = 1; i < PTS.length; i++) {
    if (s <= LENS[i]) {
      const k = (s - LENS[i - 1]) / (LENS[i] - LENS[i - 1] || 1)
      return [PTS[i - 1][0] + (PTS[i][0] - PTS[i - 1][0]) * k, PTS[i - 1][1] + (PTS[i][1] - PTS[i - 1][1]) * k]
    }
  }
  return PTS[PTS.length - 1]
}
// Fraction of the bus at which a y coordinate is first reached.
const fracAtY = (y) => {
  for (let i = 1; i < PTS.length; i++) if (PTS[i][1] >= y) {
    const k = (y - PTS[i - 1][1]) / (PTS[i][1] - PTS[i - 1][1] || 1)
    return (LENS[i - 1] + (LENS[i] - LENS[i - 1]) * k) / TOTAL
  }
  return 1
}

// Component glow: 0 before the signal arrives, 1 after.
const useLit = (p, y) => useTransform(p, [fracAtY(y) - 0.03, fracAtY(y)], [0, 1])

const RED = '#DC2626'
const GREY = 'rgba(63,63,70,0.35)'

export function CircuitRail() {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 22, restDelta: 0.0005 })
  const hx = useTransform(p, (v) => pointAt(v)[0])
  const hy = useTransform(p, (v) => pointAt(v)[1])
  const phase = useTransform(p, [0, 1], [0, Math.PI * 10])
  const wave = useTransform(phase, (ph) => {
    let d = ''
    for (let x = 0; x <= 48; x += 2) {
      const y = 382 + 11 * Math.sin(ph + x * 0.26) * Math.exp(-((x - 24) ** 2) / 900)
      d += `${x ? 'L' : 'M'}${x + 4} ${y.toFixed(2)}`
    }
    return d
  })
  const rLit = useLit(p, 92)
  const cLit = useLit(p, 155)
  const chipLit = useLit(p, 213)
  const outLit = useLit(p, 320)
  const chipFill = useTransform(chipLit, (v) => `rgba(220,38,38,${0.06 + v * 0.14})`)
  const chipStroke = useTransform(chipLit, (v) => (v > 0.5 ? RED : 'rgba(63,63,70,0.55)'))
  const rStroke = useTransform(rLit, (v) => (v > 0.5 ? RED : GREY))
  const cStroke = useTransform(cLit, (v) => (v > 0.5 ? RED : GREY))

  if (reduce) return null
  return (
    <div aria-hidden className="pointer-events-none fixed right-2 lg:right-4 top-1/2 -translate-y-1/2 z-10 hidden md:block opacity-80">
      <svg width="56" height="420" viewBox="0 0 56 420" fill="none">
        <defs>
          <filter id="cr-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.2" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* base trace + travelled signal */}
        <path d={D} stroke={GREY} strokeWidth="1.6" strokeLinejoin="round" />
        <motion.path d={D} stroke={RED} strokeWidth="2" strokeLinejoin="round" style={{ pathLength: p }} filter="url(#cr-glow)" />

        {/* vias */}
        {[PTS[0], PTS[3], PTS[6], PTS[9]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.4" fill="#F4F4F5" stroke="rgba(63,63,70,0.55)" strokeWidth="1.2" />
        ))}

        {/* resistor on the x=14 leg */}
        <rect x="9" y="80" width="10" height="24" rx="2" fill="#F4F4F5" />
        <motion.path d="M14 80 L9 84 L19 88 L9 92 L19 96 L9 100 L14 104" stroke={rStroke} strokeWidth="1.4" strokeLinejoin="round" />

        {/* capacitor on the x=28 leg */}
        <rect x="18" y="150" width="20" height="10" fill="#F4F4F5" />
        <motion.line x1="19" x2="37" y1="152" y2="152" stroke={cStroke} strokeWidth="2" />
        <motion.line x1="19" x2="37" y1="158" y2="158" stroke={cStroke} strokeWidth="2" />

        {/* AI chip on the x=42 leg */}
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <line x1="28" x2="33" y1={201 + i * 8} y2={201 + i * 8} stroke={GREY} strokeWidth="1.2" />
            <line x1="51" x2="55" y1={201 + i * 8} y2={201 + i * 8} stroke={GREY} strokeWidth="1.2" />
          </g>
        ))}
        <motion.rect x="33" y="196" width="18" height="34" rx="3" style={{ fill: chipFill, stroke: chipStroke }} strokeWidth="1.4" />
        <text x="42" y="216" textAnchor="middle" fontSize="7" fontWeight="800" fill="#18181B" fontFamily="ui-monospace, monospace">AI</text>

        {/* output LED */}
        <motion.circle cx="28" cy="320" r="5" fill={RED} style={{ opacity: outLit }} filter="url(#cr-glow)" />
        <circle cx="28" cy="320" r="5" stroke="rgba(63,63,70,0.55)" strokeWidth="1.2" />

        {/* oscilloscope */}
        <rect x="3" y="362" width="50" height="40" rx="6" fill="rgba(9,9,11,0.88)" />
        <path d="M4 382 H52 M28 363 V401" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
        <motion.path d={wave} stroke="#EF4444" strokeWidth="1.5" filter="url(#cr-glow)" />

        {/* signal head */}
        <motion.circle cx={hx} cy={hy} r="3.6" fill={RED} filter="url(#cr-glow)" />
        <motion.circle cx={hx} cy={hy} r="1.6" fill="#fff" />
      </svg>
    </div>
  )
}
