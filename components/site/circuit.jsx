'use client'

/* Software rail fixed to the right edge (tablet and up). A git-style commit
   graph runs down the page: the main branch forks into a feature branch
   (feat/ai-model) and merges back. As you scroll, the HEAD cursor moves along
   main, commits get "checked out" when HEAD reaches them, the branch lane
   draws in, and a mini terminal at the bottom shows a build progressing with
   a blinking caret. Respects prefers-reduced-motion; hidden on phones. */

import { motion, useScroll, useTransform, useSpring, useReducedMotion, useMotionValueEvent } from 'framer-motion'
import { useState } from 'react'

const RED = '#D9133A'
const INK = '#0F172A'
const LINE = 'rgba(51,65,85,0.28)'

const MAIN_X = 18
const TOP = 10
const BOTTOM = 300
const COMMITS = [10, 58, 106, 154, 202, 250, 300] // y of commits on main
const BRANCH = 'M18 70 C18 86 40 86 40 102 L40 190 C40 206 18 206 18 222'
const BRANCH_DOTS = [122, 146, 170] // commits on the feature branch (x=40)
const frac = (y) => (y - TOP) / (BOTTOM - TOP)

function Commit({ p, y, x = MAIN_X, small }) {
  const lit = useTransform(p, [frac(y) - 0.02, frac(y)], [0, 1])
  const fill = useTransform(lit, (v) => (v > 0.5 ? RED : '#F1F5F9'))
  const stroke = useTransform(lit, (v) => (v > 0.5 ? RED : 'rgba(51,65,85,0.55)'))
  return <motion.circle cx={x} cy={y} r={small ? 3 : 4.2} style={{ fill, stroke }} strokeWidth="1.4" />
}

const STEPS = ['init', 'install', 'compile', 'train', 'test', 'deploy']

export function CircuitRail() {
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll()
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 22, restDelta: 0.0005 })
  const headY = useTransform(p, [0, 1], [TOP, BOTTOM])
  const branchLen = useTransform(p, [frac(70), frac(222)], [0, 1])
  const barW = useTransform(p, [0, 1], [0, 46])
  const [pct, setPct] = useState(0)
  useMotionValueEvent(p, 'change', (v) => setPct(Math.round(Math.max(0, Math.min(1, v)) * 100)))
  const step = STEPS[Math.min(STEPS.length - 1, Math.floor((pct / 100) * STEPS.length))]

  if (reduce) return null
  return (
    <div aria-hidden className="pointer-events-none fixed right-2 lg:right-4 top-1/2 -translate-y-1/2 z-10 hidden md:block opacity-90">
      <svg width="64" height="400" viewBox="0 0 64 400" fill="none" fontFamily="ui-monospace, SFMono-Regular, monospace">
        <defs>
          <filter id="cr-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="2" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* main branch: base + progress */}
        <path d={`M${MAIN_X} ${TOP} V${BOTTOM}`} stroke={LINE} strokeWidth="1.6" />
        <motion.path d={`M${MAIN_X} ${TOP} V${BOTTOM}`} stroke={INK} strokeWidth="2" strokeLinecap="round" style={{ pathLength: p }} />

        {/* feature branch fork + merge */}
        <path d={BRANCH} stroke={LINE} strokeWidth="1.4" strokeDasharray="3 3" />
        <motion.path d={BRANCH} stroke={RED} strokeWidth="1.8" strokeLinecap="round" style={{ pathLength: branchLen }} filter="url(#cr-glow)" />
        <text x="45" y="98" fontSize="5.5" fill="#64748B" transform="rotate(90 45 98)">feat/ai</text>

        {COMMITS.map((y) => <Commit key={y} p={p} y={y} />)}
        {BRANCH_DOTS.map((y) => <Commit key={y} p={p} y={y} x={40} small />)}

        {/* HEAD cursor */}
        <motion.g style={{ y: headY }}>
          <rect x={MAIN_X + 7} y={-5} width="22" height="10" rx="2" fill={RED} />
          <text x={MAIN_X + 18} y="2.2" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="#fff">HEAD</text>
          <circle cx={MAIN_X} cy="0" r="6.5" stroke={RED} strokeWidth="1.2" fill="none" filter="url(#cr-glow)" />
          <circle cx={MAIN_X} cy="0" r="2" fill="#fff" />
        </motion.g>

        {/* mini terminal */}
        <rect x="2" y="322" width="60" height="70" rx="7" fill="rgba(2,6,23,0.92)" />
        <circle cx="9" cy="329" r="1.6" fill="#F0324B" />
        <circle cx="14" cy="329" r="1.6" fill="#64748B" />
        <circle cx="19" cy="329" r="1.6" fill="#64748B" />
        <text x="7" y="345" fontSize="6" fill="#94A3B8">$ run</text>
        <text x="7" y="355" fontSize="6" fill="#F1F5F9">{step}</text>
        <motion.rect x="7" y="361" height="4" rx="2" fill={RED} style={{ width: barW }} />
        <rect x="7" y="361" width="46" height="4" rx="2" stroke="rgba(148,163,184,0.35)" strokeWidth="0.6" />
        <text x="7" y="380" fontSize="6.5" fontWeight="700" fill="#F0324B">{pct}%</text>
        <rect x="27" y="374" width="4" height="7" fill="#F1F5F9" className="animate-pulse" />
      </svg>
    </div>
  )
}
