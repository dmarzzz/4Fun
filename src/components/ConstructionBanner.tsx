"use client"

// The "under construction" plate, shown on every page from the root layout.
// To take it down: remove <ConstructionBanner /> from src/app/layout.tsx (and delete this file and its .css).
//
// It is the DARC-1 nameplate card ("holo-rainbow") at warning size, in the middle of the window over the page:
// a thin clear plate with a lit rim, holding an image that has depth. At rest it sits in the warning end of the
// spectrum (yellow through red) and its rim and glow beat. Everything behind the front face is placed in 3D
// (units = px of a plate 364 wide, z = distance behind the face) and projected through the plate from the viewer's eye, so moving the pointer
// changes the viewing angle and the layers slide against each other. As in a rainbow hologram, the vertical
// angle is spent on colour: the image runs through the spectrum as the pointer goes up or down, and the replay
// colour also changes a little across the plate. The lettering sits on the front face and stays white.
// The plate never takes pointer events, so nothing under it stops working. Because it covers the middle of the
// page, it also gets out of the way: with a mouse over it, it clears to a faint ghost so the page beneath can be
// read and clicked, and comes back when the mouse leaves. On a touch screen a tap on the plate clears it for
// CLEAR_MS (that first tap is not passed on, since whatever was under it could not be seen). Keyboard focus on
// something under the plate clears it too.

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { Electrolize } from "next/font/google"
import "./ConstructionBanner.css"

const electrolize = Electrolize({ weight: "400", subsets: ["latin"], display: "swap" })

const TITLE = ["UNDER", "CONSTRUCTION"] // one line on a wide window, two on a tall one
const NOTE = "Links may not work"

const W = 364 // plate width; its height (H, in the same units) follows the window
const H0 = 104
const M = 20 // canvas margin around the plate
const RAD = 3
const INNER = W - 48 // the title is fitted to this width
const FS0 = 24 // title size before fitting, in units
const FS_MAX = 44
const BEAT = 1.3 // seconds between warning pulses
const CLEAR_MS = 8000 // how long a tap keeps the plate clear
const D = 520 // eye distance from the plate
const THICK = 13
const Z_GRID = 150
const NM_Y = 0.36 // nm of replay wavelength per unit down and across the plate
const NM_X = 0.1

function sstep(a: number, b: number, x: number) {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

// colour of one wavelength of light (nm), each channel 0..1
function spec(l: number): [number, number, number] {
  let r = 0
  let g = 0
  let b = 0
  l = Math.min(650, Math.max(432, l))
  if (l < 440) {
    r = ((440 - l) / 60) * 0.75
    b = 1
  } else if (l < 490) {
    g = (l - 440) / 50
    b = 1
  } else if (l < 510) {
    g = 1
    b = (510 - l) / 20
  } else if (l < 580) {
    r = (l - 510) / 70
    g = 1
  } else if (l < 645) {
    r = 1
    g = (645 - l) / 65
  } else r = 1
  const w = 0.1 + 0.22 * (1 - sstep(440, 500, l)) // deep blue is dark to the eye: lift it toward white
  return [w + (1 - w) * Math.pow(r, 0.8), w + (1 - w) * Math.pow(g, 0.8), w + (1 - w) * Math.pow(b, 0.8)]
}

function triplet(c: [number, number, number]) {
  return Math.round(255 * c[0]) + "," + Math.round(255 * c[1]) + "," + Math.round(255 * c[2])
}

// the terrain sheet: a lattice inclined away from the viewer, near edge low, far edge high
const NX = 17
const NZ = 9
const TER: [number, number, number][] = []
for (let j = 0; j < NZ; j++) {
  for (let i = 0; i < NX; i++) {
    let h =
      15 * Math.sin(i * 0.56 + 1.3) * Math.cos(j * 0.52 + 0.4) +
      9 * Math.sin(i * 0.27 + j * 0.83 + 2.1) +
      5 * Math.cos(i * 1.1 - j * 0.4)
    h *= 0.35 + 0.65 * sstep(0, 5, j) // flatter at the near edge
    TER.push([-40 + i * 20, 30 - j * 10.5 - h, 30 + j * 12])
  }
}
const NODES = [3 * NX + 6, 5 * NX + 10, 6 * NX + 13, 2 * NX + 12, 7 * NX + 8] // a few lit vertices

function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.moveTo(x + r, y)
  c.lineTo(x + w - r, y)
  c.arcTo(x + w, y, x + w, y + r, r)
  c.lineTo(x + w, y + h - r)
  c.arcTo(x + w, y + h, x + w - r, y + h, r)
  c.lineTo(x + r, y + h)
  c.arcTo(x, y + h, x, y + h - r, r)
  c.lineTo(x, y + r)
  c.arcTo(x, y, x + r, y, r)
  c.closePath()
}

// The home page, the talks list and the events page are finished, so the plate stays off them.
const FINISHED = ["/", "/talks", "/events"]

export function ConstructionBanner() {
  const path = usePathname()
  return path && FINISHED.includes(path) ? null : <Plate />
}

function Plate() {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nameRef = useRef<HTMLParagraphElement>(null)
  const noteRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const host = hostRef.current
    const cv = canvasRef.current
    const nameEl = nameRef.current
    const noteEl = noteRef.current
    const c = cv ? cv.getContext("2d") : null
    if (!host || !cv || !nameEl || !noteEl || !c) return

    const still = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    const family = electrolize.style.fontFamily
    const t0 = performance.now()
    const cur = { x: 0, y: 0, vx: 0, vy: 0, set: false }
    let scale = 1
    let H = H0
    let k = 1
    let raf = 0
    let dead = false
    let lastT = 0
    let ptr: { x: number; y: number } | null = null
    let ptrMouse = false
    let hover = 0
    let prox = 0
    let see = 1 // 1 = the plate is solid, 0 = cleared to a ghost
    let clearUntil = 0
    let swallowUntil = 0
    let focusClear = false
    let timer = 0
    let fs = FS0
    let lastGlow = -1
    let glyphs: [string, number, number][] = []

    function size() {
      const hr = host!.getBoundingClientRect()
      scale = hr.width / W || 1
      H = hr.height / scale || H0
      const dpr = Math.min(3, window.devicePixelRatio || 1)
      const w = Math.round((W + 2 * M) * scale * dpr)
      const h = Math.round((H + 2 * M) * scale * dpr)
      if (cv!.width !== w || cv!.height !== h) {
        cv!.width = w
        cv!.height = h
      }
      k = scale * dpr
    }

    // fit the title to the plate (its widest row to the inner width, the whole block to the height), then note
    // where each letter sits so its body can be drawn behind it
    function measure() {
      const lines = nameEl!.querySelectorAll(".ucb-l")
      if (!lines.length) return
      host!.style.setProperty("--fs", String(FS0))
      const ls = parseFloat(getComputedStyle(nameEl!).letterSpacing) || 0
      const rows: { [y: number]: [number, number] } = {}
      for (let i = 0; i < lines.length; i++) {
        const bs = lines[i].querySelectorAll("b")
        const base = lines[i].querySelector("u")
        if (!bs.length || !base) continue
        const y = Math.round(base.getBoundingClientRect().top)
        const l = bs[0].getBoundingClientRect().left
        const r = bs[bs.length - 1].getBoundingClientRect().right - ls
        if (rows[y]) rows[y] = [Math.min(rows[y][0], l), Math.max(rows[y][1], r)]
        else rows[y] = [l, r]
      }
      let natural = 0
      for (const y in rows) natural = Math.max(natural, (rows[y][1] - rows[y][0]) / scale)
      if (natural > 0) fs = Math.min(FS_MAX, (FS0 * INNER) / natural)
      host!.style.setProperty("--fs", fs.toFixed(3))
      const nr = nameEl!.getBoundingClientRect()
      const content = noteEl!.getBoundingClientRect().bottom - nr.top
      const avail = (H - 32) * scale
      if (content > avail && nr.height > 0) {
        fs = Math.max(10, (fs * (avail - (content - nr.height))) / nr.height)
        host!.style.setProperty("--fs", fs.toFixed(3))
      }
      const hr = host!.getBoundingClientRect()
      glyphs = []
      for (let i = 0; i < lines.length; i++) {
        const bs = lines[i].querySelectorAll("b")
        const base = lines[i].querySelector("u")
        if (!base) continue
        const by = base.getBoundingClientRect().top // an empty inline block sits on the baseline
        for (let j = 0; j < bs.length; j++) {
          glyphs.push([
            bs[j].textContent || "",
            (bs[j].getBoundingClientRect().left - hr.left) / scale - W / 2,
            (by - hr.top) / scale - H / 2,
          ])
        }
      }
    }

    function draw(now: number, dt: number) {
      const ctx = c!
      const r = host!.getBoundingClientRect()
      const tg = ptr
        ? { x: (ptr.x - (r.left + r.width / 2)) / scale, y: (ptr.y - (r.top + r.height / 2)) / scale, has: true }
        : { x: 0, y: 0, has: false }
      const t = (now - t0) / 1000
      if (!cur.set || still) {
        cur.x = tg.x
        cur.y = tg.y
        cur.set = true
      } else {
        cur.vx += ((tg.x - cur.x) * 70 - cur.vx * 15) * dt
        cur.vy += ((tg.y - cur.y) * 70 - cur.vy * 15) * dt
        cur.x += cur.vx * dt
        cur.y += cur.vy * dt
      }
      const inside = tg.has && Math.abs(tg.x) < W / 2 && Math.abs(tg.y) < H / 2 ? 1 : 0
      hover += (inside - hover) * (still ? 1 : 1 - Math.exp(-dt * 6))
      const wantClear = (inside && ptrMouse) || now < clearUntil || focusClear
      see += ((wantClear ? 0 : 1) - see) * (still ? 1 : 1 - Math.exp(-dt * 10))
      host!.style.setProperty("--see", see.toFixed(3))
      prox += ((tg.has ? 1 : 0) - prox) * (still ? 1 : 1 - Math.exp(-dt * 2.5))
      // view angle (tangent). At rest: a little off axis, with a slow wander so the depth and the colour show.
      const rest = 1 - prox
      let ax = 0.33 * Math.tanh(cur.x / 520)
      let ay = 0.25 * Math.tanh(cur.y / 400)
      ax += rest * 0.11 + (still ? 0 : (0.045 + 0.05 * rest) * Math.sin(t * 0.31))
      ay += rest * -0.2 + (still ? 0 : 0.03 * Math.sin(t * 0.23 + 1.1))
      const tq = Math.min(1, Math.max(0, (ay + 0.25) / 0.25))
      // at rest the plate replays in the warning end of the spectrum; the pointer still runs it through the rest
      const lam0 = 446 + 146 * Math.pow(tq, 2.2) + rest * (still ? 150 : 150 + 22 * Math.sin(t * 0.21))
      ay *= 0.3 // vertical angle: colour, not parallax
      // the warning pulse: comes on fast, dies away, every BEAT seconds
      const ph = (t / BEAT) % 1
      const beat = still ? 0.8 : Math.min(1, ph * 14) * Math.exp(-ph * 3.1)
      host!.style.setProperty("--beat", beat.toFixed(3))

      // the plate's colours, for the glow around it and behind the title
      if (Math.abs(lam0 - lastGlow) > 0.75) {
        lastGlow = lam0
        host!.style.setProperty("--ha", triplet(spec(lam0 - 25)))
        host!.style.setProperty("--hb", triplet(spec(lam0 + 45)))
      }

      // the replay colour over the plate: wavelength rises down and across it. white = plain light mixed in
      function hue(alpha: number, white: number) {
        const gl = Math.sqrt(NM_X * NM_X + NM_Y * NM_Y)
        const dx = NM_X / gl
        const dy = NM_Y / gl
        const L = 230
        const gr = ctx.createLinearGradient(-dx * L, -dy * L, dx * L, dy * L)
        for (let z = 0; z <= 14; z++) {
          const w = spec(lam0 + (z / 7 - 1) * L * gl)
          gr.addColorStop(
            z / 14,
            "rgba(" +
              Math.round(255 * (white + (1 - white) * w[0])) +
              "," +
              Math.round(255 * (white + (1 - white) * w[1])) +
              "," +
              Math.round(255 * (white + (1 - white) * w[2])) +
              "," +
              alpha.toFixed(3) +
              ")"
          )
        }
        return gr
      }
      const zs = 1 + 0.14 * hover // under the pointer the image opens a little deeper
      const gain = 1 + 0.22 * hover
      const ex = ax * D
      const ey = ay * D
      const px = Math.max(1, 0.62 * Math.pow(k, 0.9)) / k // one hairline, in units

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = "source-over"
      ctx.clearRect(0, 0, cv!.width, cv!.height)
      ctx.setTransform(k, 0, 0, k, (M + W / 2) * k, (M + H / 2) * k)
      ctx.lineJoin = "round"
      ctx.lineCap = "butt"

      ctx.save()
      ctx.beginPath()
      rrect(ctx, -W / 2, -H / 2, W, H, RAD)
      ctx.clip()
      ctx.globalCompositeOperation = "lighter"

      // terrain sheet
      const P: number[] = []
      const st = Math.min(1.7, H / H0) // a taller plate holds a larger sheet
      for (let i = 0; i < TER.length; i++) {
        const v = TER[i]
        const zz = v[2] * zs
        const q = zz / (D + zz)
        P.push(v[0] * st + (ex - v[0] * st) * q, v[1] * st + (ey - v[1] * st) * q)
      }
      ctx.lineWidth = px * 1.15
      for (let j = 0; j < NZ; j++) {
        ctx.strokeStyle = "rgba(255,255,255," + ((0.98 - (0.46 * j) / (NZ - 1)) * gain).toFixed(3) + ")"
        ctx.beginPath()
        for (let i = 0; i < NX; i++) {
          const q = 2 * (j * NX + i)
          if (i) ctx.lineTo(P[q], P[q + 1])
          else ctx.moveTo(P[q], P[q + 1])
        }
        if (j < NZ - 1) {
          for (let i = 0; i < NX; i++) {
            const q = 2 * (j * NX + i)
            ctx.moveTo(P[q], P[q + 1])
            ctx.lineTo(P[q + 2 * NX], P[q + 2 * NX + 1])
          }
        }
        ctx.stroke()
        if (j < NZ - 1) {
          // the sheet has a faint surface, so the colour has something to sit on
          ctx.fillStyle = "rgba(255,255,255," + (0.085 - (0.04 * j) / (NZ - 1)).toFixed(3) + ")"
          ctx.beginPath()
          for (let i = 0; i < NX; i++) {
            const q = 2 * (j * NX + i)
            if (i) ctx.lineTo(P[q], P[q + 1])
            else ctx.moveTo(P[q], P[q + 1])
          }
          for (let i = NX - 1; i >= 0; i--) {
            const q = 2 * ((j + 1) * NX + i)
            ctx.lineTo(P[q], P[q + 1])
          }
          ctx.fill()
        }
      }
      ctx.fillStyle = "rgba(255,255,255," + Math.min(1, 0.95 * gain).toFixed(3) + ")"
      for (let i = 0; i < NODES.length; i++) {
        const q = 2 * NODES[i]
        ctx.beginPath()
        ctx.arc(P[q], P[q + 1], px * 1.5, 0, 6.2832)
        ctx.fill()
      }
      // the lettering runs the whole width: the sheet stays quiet behind it and comes up toward the right
      ctx.globalCompositeOperation = "destination-in"
      const mask = ctx.createLinearGradient(-90, 0, 170, 30)
      mask.addColorStop(0, "rgba(0,0,0,.1)")
      mask.addColorStop(1, "rgba(0,0,0,.62)")
      ctx.fillStyle = mask
      ctx.fillRect(-W / 2 - M, -H / 2 - M, W + 2 * M, H + 2 * M)
      ctx.globalCompositeOperation = "lighter"

      // reference grid, far behind
      const pitch = 15
      const zg = Z_GRID * zs
      const qg = zg / (D + zg)
      for (let major = 0; major < 2; major++) {
        ctx.lineWidth = px
        ctx.strokeStyle = "rgba(255,255,255," + ((major ? 0.4 : 0.17) * gain).toFixed(3) + ")"
        ctx.beginPath()
        for (let n = -24; n <= 24; n++) {
          if ((n % 4 === 0) !== !!major) continue
          const x = n * pitch + (ex - n * pitch) * qg
          if (x > -W / 2 - 2 && x < W / 2 + 2) {
            ctx.moveTo(x, -H / 2)
            ctx.lineTo(x, H / 2)
          }
          const y = n * pitch + (ey - n * pitch) * qg
          if (y > -H / 2 - 2 && y < H / 2 + 2) {
            ctx.moveTo(-W / 2, y)
            ctx.lineTo(W / 2, y)
          }
        }
        ctx.stroke()
      }

      // the body of the letters: two outlines receding behind the lit face
      if (glyphs.length) {
        ctx.font = fs.toFixed(3) + "px " + family
        ctx.textBaseline = "alphabetic"
        ctx.lineWidth = px * 0.9
        for (let layer = 0; layer < 2; layer++) {
          const zz = (layer ? 11 : 5.5) * zs
          const q = zz / (D + zz)
          ctx.strokeStyle = "rgba(255,255,255," + ((layer ? 0.38 : 0.62) * gain).toFixed(3) + ")"
          for (let i = 0; i < glyphs.length; i++) {
            const v = glyphs[i]
            ctx.setTransform(
              k * (1 - q),
              0,
              0,
              k * (1 - q),
              (M + W / 2 + v[1] + (ex - v[1]) * q) * k,
              (M + H / 2 + v[2] + (ey - v[2]) * q) * k
            )
            ctx.strokeText(v[0], 0, 0)
          }
        }
        ctx.setTransform(k, 0, 0, k, (M + W / 2) * k, (M + H / 2) * k)
      }

      // replay colour: everything drawn so far takes the spectral colour of its place on the plate
      ctx.globalCompositeOperation = "source-atop"
      ctx.fillStyle = hue(1, 0)
      ctx.fillRect(-W / 2, -H / 2, W, H)
      ctx.globalCompositeOperation = "lighter"
      ctx.fillStyle = hue(0.05 + 0.015 * hover, 0)
      ctx.fillRect(-W / 2, -H / 2, W, H)
      ctx.restore()

      // the plate: back rim, lit edge wall between the two faces, front rim
      ctx.globalCompositeOperation = "lighter"
      const qb = THICK / (D + THICK)
      const bx = -W / 2 + (ex + W / 2) * qb
      const by = -H / 2 + (ey + H / 2) * qb
      const bw = W * (1 - qb)
      const bh = H * (1 - qb)
      ctx.beginPath()
      rrect(ctx, -W / 2, -H / 2, W, H, RAD)
      rrect(ctx, bx, by, bw, bh, RAD * (1 - qb))
      ctx.fillStyle = hue(0.3, 0.05)
      ctx.fill("evenodd")
      ctx.beginPath()
      rrect(ctx, bx, by, bw, bh, RAD * (1 - qb))
      ctx.lineWidth = px
      ctx.strokeStyle = hue(0.6, 0.1)
      ctx.stroke()
      ctx.beginPath()
      rrect(ctx, -W / 2, -H / 2, W, H, RAD)
      ctx.lineWidth = px * 7
      ctx.strokeStyle = hue(0.05 + 0.13 * beat, 0)
      ctx.stroke()
      ctx.lineWidth = px * 2.6
      ctx.strokeStyle = hue(0.17 + 0.05 * hover + 0.2 * beat, 0.15)
      ctx.stroke()
      ctx.globalCompositeOperation = "source-over"
      ctx.lineWidth = px
      ctx.strokeStyle = hue(Math.min(1, 0.7 + 0.14 * hover + 0.3 * beat), 0.5)
      ctx.stroke()
    }

    function plan() {
      if (!raf && !dead && !still && !document.hidden) raf = requestAnimationFrame(frame)
    }
    function frame(now: number) {
      raf = 0
      if (dead) return
      if (now - lastT >= 30) {
        const dt = Math.min(0.05, (now - lastT) / 1000 || 0.033)
        lastT = now
        draw(now, dt)
      }
      plan()
    }
    function once() {
      size()
      draw(performance.now(), 0.033)
    }
    function onMove(e: PointerEvent) {
      ptr = { x: e.clientX, y: e.clientY }
      ptrMouse = e.pointerType === "mouse"
      if (still) once()
    }
    // a tap on the plate clears it for a while; if the plate was solid, the tap itself goes no further
    function onDown(e: PointerEvent) {
      if (e.pointerType === "mouse") return
      const r = host!.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return
      const now = performance.now()
      if (see > 0.5) swallowUntil = now + 800
      clearUntil = now + CLEAR_MS
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (!dead && still) once()
      }, CLEAR_MS + 50)
      if (still) once()
    }
    function onClick(e: MouseEvent) {
      if (performance.now() > swallowUntil) return
      swallowUntil = 0
      e.preventDefault()
      e.stopPropagation()
    }
    function onFocus(e: FocusEvent) {
      const el = e.target as Element | null
      focusClear = false
      if (el && el.matches && el.matches(":focus-visible")) {
        const a = el.getBoundingClientRect()
        const r = host!.getBoundingClientRect()
        focusClear = a.right > r.left && a.left < r.right && a.bottom > r.top && a.top < r.bottom
      }
      if (still) once()
    }
    function onBlur() {
      focusClear = false
      if (still) once()
    }
    function onLeave() {
      ptr = null
      if (still) once()
    }
    function onVis() {
      lastT = performance.now()
      plan()
    }
    function onSize() {
      size()
      measure()
      if (still) once()
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("click", onClick, true)
    document.addEventListener("focusin", onFocus)
    document.addEventListener("focusout", onBlur)
    document.documentElement.addEventListener("pointerleave", onLeave)
    document.addEventListener("visibilitychange", onVis)
    window.addEventListener("resize", onSize)
    size()
    measure()
    once()
    plan()
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (dead) return
        measure()
        once()
      })
    }

    return () => {
      dead = true
      if (raf) cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("click", onClick, true)
      document.removeEventListener("focusin", onFocus)
      document.removeEventListener("focusout", onBlur)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      document.removeEventListener("visibilitychange", onVis)
      window.removeEventListener("resize", onSize)
    }
  }, [])

  return (
    <div ref={hostRef} className={`ucb ${electrolize.className}`} role="note" aria-label="Under construction. Links may not work.">
      <div className="ucb-h" />
      <div className="ucb-g" />
      <canvas ref={canvasRef} className="ucb-c" aria-hidden="true" />
      <div className="ucb-x" aria-hidden="true">
        <p ref={nameRef} className="ucb-n">
          {TITLE.map((word) => (
            <span key={word} className="ucb-l">
              {word.split("").map((ch, i) => (
                <b key={i}>{ch}</b>
              ))}
              <u />
            </span>
          ))}
        </p>
        <p ref={noteRef} className="ucb-s">
          {NOTE}
        </p>
      </div>
    </div>
  )
}
