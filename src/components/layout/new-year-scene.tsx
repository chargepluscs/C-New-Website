'use client'

import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

import styles from './new-year-scene.module.css'

const COLORS = ['#00e070', '#5cf0a0', '#ffd166', '#f2faf4', '#2dd4bf']
/** When the year has rolled over (matches the `roll` animation in the CSS module). */
const MIDNIGHT_MS = 1250
/** Fireworks stay above the skyline, in the top part of the panel. */
const SKY_HEIGHT = 200

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string }
type Rocket = { x: number; y: number; targetY: number; color: string }
type Paper = Spark & { size: number; angle: number; spin: number }

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
const between = (min: number, max: number) => min + Math.random() * (max - min)

function burst(x: number, y: number, color: string, size = between(0.8, 1.35)): Spark[] {
  const count = Math.round(44 * size)
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2
    // Two rings: a wide one and a smaller one inside it.
    const speed = (i % 3 === 0 ? between(45, 70) : between(110, 145)) * size
    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life: between(1.1, 1.9),
      color: Math.random() < 0.25 ? '#f2faf4' : color,
    }
  })
}

/** Fireworks and one shower of confetti, behind the popup's text. Runs only while `active`. */
export function Fireworks({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!active || !canvas || !ctx) return

    let width = 0
    let height = 0
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    let sparks: Spark[] = []
    let rockets: Rocket[] = []
    let papers: Paper[] = []

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      ctx.lineCap = 'round'
      ctx.lineWidth = 2
      // Crossing sparks add up, so the middle of a burst glows.
      ctx.globalCompositeOperation = 'lighter'
      for (const s of sparks) {
        ctx.globalAlpha = Math.max(0, 1 - s.age / s.life)
        ctx.strokeStyle = s.color
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x - s.vx * 0.09, s.y - s.vy * 0.09)
        ctx.stroke()
      }
      for (const r of rockets) {
        ctx.globalAlpha = 0.9
        ctx.strokeStyle = r.color
        ctx.beginPath()
        ctx.moveTo(r.x, r.y)
        ctx.lineTo(r.x, r.y + 12)
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
      for (const p of papers) {
        ctx.save()
        ctx.globalAlpha = Math.min(1, (p.life - p.age) * 1.5) * 0.9
        ctx.fillStyle = p.color
        ctx.translate(p.x, p.y)
        ctx.rotate(p.angle)
        // Narrowing the width looks like the paper turning over as it falls.
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size * Math.cos(p.angle * 1.7), p.size / 2)
        ctx.restore()
      }
      ctx.globalAlpha = 1
    }

    resize()
    const observer = new ResizeObserver(() => {
      resize()
      draw()
    })
    observer.observe(canvas)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // One still picture: fireworks already open in the sky.
      const still = () => {
        sparks = [
          [0.16, 62, '#ffd166'],
          [0.84, 52, '#00e070'],
          [0.7, 118, '#5cf0a0'],
        ].flatMap(([x, y, color]) =>
          burst(width * (x as number), y as number, color as string, 1).map((s) => ({
            ...s,
            x: s.x + s.vx * 0.32,
            y: s.y + s.vy * 0.32,
            age: 0.3,
          })),
        )
        draw()
      }
      still()
      return () => observer.disconnect()
    }

    let frame = 0
    let last = performance.now()
    let clock = 0
    let celebrated = false
    let nextRocket = 0.2
    let nextPaper = 5

    const launch = (x = between(0.1, 0.9)) =>
      rockets.push({ x: width * x, y: SKY_HEIGHT - 45, targetY: between(26, 88), color: pick(COLORS) })

    const tick = (now: number) => {
      // A tab that was in the background doesn't jump ahead.
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      clock += dt

      if (!celebrated && clock * 1000 >= MIDNIGHT_MS) {
        celebrated = true
        for (const x of [0.1, 0.24, 0.5, 0.76, 0.9]) launch(x)
        papers = Array.from({ length: 70 }, () => ({
          x: width / 2 + between(-90, 90),
          y: 90,
          vx: between(-150, 150),
          vy: between(-230, -60),
          age: 0,
          life: between(2.6, 4.2),
          color: pick(COLORS),
          size: between(6, 11),
          angle: between(0, 6),
          spin: between(-6, 6),
        }))
      }
      if (clock > nextRocket) {
        launch()
        nextRocket = clock + between(0.45, 1)
      }
      // After the shower, a few papers keep drifting down.
      if (clock > nextPaper) {
        papers.push({
          x: between(0, width),
          y: -10,
          vx: between(-20, 20),
          vy: 60,
          age: 0,
          life: between(4, 6.5),
          color: pick(COLORS),
          size: between(5, 9),
          angle: between(0, 6),
          spin: between(-4, 4),
        })
        nextPaper = clock + between(0.25, 0.6)
      }

      rockets = rockets.filter((r) => {
        r.y -= 210 * dt
        if (r.y > r.targetY) return true
        sparks.push(...burst(r.x, r.y, r.color))
        return false
      })
      for (const s of sparks) {
        s.vx *= 1 - 1.4 * dt
        s.vy = s.vy * (1 - 1.4 * dt) + 42 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.age += dt
      }
      for (const p of papers) {
        p.vx *= 1 - 1.1 * dt
        p.vy = Math.min(p.vy + 260 * dt, 95)
        p.x += (p.vx + Math.sin(p.age * 4 + p.size) * 22) * dt
        p.y += p.vy * dt
        p.angle += p.spin * dt
        p.age += dt
      }
      sparks = sparks.filter((s) => s.age < s.life)
      papers = papers.filter((p) => p.age < p.life)

      draw()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      ctx.clearRect(0, 0, width, height)
    }
  }, [active])

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
}

const STARS = [
  [6, 18], [14, 44], [23, 12], [31, 30], [42, 9], [55, 17], [63, 7], [72, 28], [81, 13], [90, 38], [95, 16],
]
// Lit windows: x, y in the skyline drawing.
const WINDOWS = [
  [318, 48], [328, 58], [318, 68], [352, 38], [362, 50], [352, 62], [362, 74], [398, 56], [408, 68],
  [436, 44], [446, 56], [436, 70], [478, 60], [488, 72],
]

/** Night over Cairo, with last year rolling over into the new one. Decoration only. */
export function NewYearScene({ year }: { year: number }) {
  const before = String(year - 1)
  return (
    <div aria-hidden className={styles.scene}>
      {STARS.map(([x, y], i) => (
        <span
          key={x}
          className={styles.star}
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 0.7}s` }}
        />
      ))}
      <div className={styles.year} dir="ltr">
        {[...String(year)].map((digit, i) => (
          <span key={i} className={cn(styles.digit, digit !== before[i] && styles.rolls)}>
            <span className={styles.reel}>
              {digit !== before[i] ? <span>{before[i]}</span> : null}
              <span>{digit}</span>
            </span>
          </span>
        ))}
      </div>
      <svg className={styles.skyline} viewBox="0 0 512 90" preserveAspectRatio="xMidYMax slice">
        <g fill="currentColor">
          <path d="M-20 90 62 26l82 64zM92 90l58-44 58 44z" />
          {/* Cairo Tower */}
          <path d="M245 90l5-58h12l5 58zM246 32l-3-10h26l-3 10zM250 22l2-7h8l2 7zM255.2 15V1h1.6v14z" />
          <path d="M296 90V66h14V40h26v50zM344 90V30h28v60zM372 90V62h16V48h30v42zM428 90V36h28v54zM456 90V64h14V52h50v38z" />
        </g>
        {WINDOWS.map(([x, y], i) => (
          <rect
            key={`${x}-${y}`}
            className={styles.window}
            x={x}
            y={y}
            width="4"
            height="5"
            style={{ animationDelay: `${-i * 1.3}s` }}
          />
        ))}
        <circle className={styles.beacon} cx="256" cy="2.5" r="2" />
      </svg>
    </div>
  )
}
