// The home page's background: a flight through a lattice of lit blocks, drawn in chunky pixels by a small renderer
// of its own. Each block stands turned and tilted so three faces show, and turns slowly. Far blocks fade into the
// ground. One grey picture is made per frame and shown three times, a few frames apart, as red, green and blue
// light, so anything that moves comes apart into colour and anything still is white.
//
// startTumble(canvas, quiet) starts it and returns a function that stops it. quiet() names the elements the
// picture should dim under (the folder tree), so words on top of it stay readable.
// ?t=<seconds> in the address draws one fixed frame, for screenshots; reduced-motion visitors get one too.

const CELL = [6, 5] // pixel size in px: desktop, phone
const LENS = 0.62 // lower is wider, and near blocks loom
const SPEED = 1.25 // flight speed, units a second
const SP = 5.6 // spacing of the lattice
const HALF = 1 // half the edge of a block
const ZN = 1.4
const ZF = 40 // how far the eye sees
const FOG = 1.5
const WEIGHT = 0.09 // line thickness in the world, so near edges are thicker
const TURN = 0.25 // radians a second
const TILT = 0.55
const SPLIT = 2 // frames between the three pictures
const DECAY = 0.55 // how much of a colour's last frame is kept (trails)
const GHOST = 0.13 // how much of the picture is left under the words
const PAD = 1.1 // the dimmed area reaches this many em past the words
const TOP = 235
const FPS = 24
const GROUND = [3, 5, 10]

type Pt = [number, number]
type Block = { x: number; y: number; z: number; d: number; ph: number }

export function startTumble(el: HTMLCanvasElement, quiet: () => Element[]): () => void {
  const lightV = [-0.45, 0.75, -0.5]
  const lightN = Math.hypot(lightV[0], lightV[1], lightV[2])
  const LIGHT = lightV.map((c) => c / lightN)
  // the six faces: axis, sign, and its four corners in order (corner i is at -1 or +1 on x, y, z by bits 1, 2, 4)
  const FACES: [number, number, number[]][] = []
  for (let k = 0; k < 3; k++)
    for (const s of [-1, 1]) {
      const b = s > 0 ? 1 << k : 0
      const [u, v] = [[2, 4], [1, 4], [1, 2]][k]
      FACES.push([k, s, [b, b + u, b + u + v, b + v]])
    }

  let cols = 0, rows = 0, cell = CELL[0], ox = 0, oy = 0, f = 1
  let ctx: CanvasRenderingContext2D | null = null
  let img: ImageData | null = null
  let mask = new Uint8Array(0)
  let cur = new Uint8Array(0)
  let AK: Float32Array[] = []
  let hist: Uint8Array[] = []
  const lean = [0, 0]
  let warm = false
  let last: number | null = null
  let cz = 0
  const ptr = { x: 0, y: 0, on: false }

  function remask() {
    if (!mask.length) return
    mask.fill(0)
    for (const e of quiet()) {
      const r = e.getBoundingClientRect()
      if (!r.width && !r.height) continue
      const pad = parseFloat(getComputedStyle(e).fontSize) * PAD
      const x0 = Math.max(0, Math.floor((r.left - pad - ox) / cell))
      const x1 = Math.min(cols - 1, Math.ceil((r.right + pad - ox) / cell) - 1)
      const y0 = Math.max(0, Math.floor((r.top - pad - oy) / cell))
      const y1 = Math.min(rows - 1, Math.ceil((r.bottom + pad - oy) / cell) - 1)
      for (let y = y0; y <= y1; y++) mask.fill(1, y * cols + x0, y * cols + x1 + 1)
    }
  }

  function layout() {
    cell = innerWidth < 700 || innerHeight < 480 ? CELL[1] : CELL[0]
    cols = Math.ceil(innerWidth / cell) + 2
    rows = Math.ceil(innerHeight / cell) + 2
    ox = (innerWidth - cols * cell) / 2
    oy = (innerHeight - rows * cell) / 2
    const n = cols * rows
    mask = new Uint8Array(n)
    remask()
    el.width = cols
    el.height = rows
    el.style.left = ox + "px"
    el.style.top = oy + "px"
    el.style.width = cols * cell + "px"
    el.style.height = rows * cell + "px"
    ctx = el.getContext("2d")
    img = ctx ? ctx.createImageData(cols, rows) : null
    AK = [0, 1, 2].map(() => new Float32Array(n))
    hist = []
    warm = false
    last = null
    f = LENS * Math.sqrt(innerWidth * innerHeight)
  }

  // ---- drawing into one grey picture ----
  function fill(P: Pt[], v: number) {
    // a convex shape, corner to corner
    let y0 = 1e9, y1 = -1e9
    for (const p of P) {
      if (p[1] < y0) y0 = p[1]
      if (p[1] > y1) y1 = p[1]
    }
    y0 = Math.max(0, Math.ceil(y0))
    y1 = Math.min(rows - 1, Math.floor(y1))
    for (let y = y0; y <= y1; y++) {
      let a = 1e9, b = -1e9
      for (let i = 0, n = P.length; i < n; i++) {
        const p = P[i], r = P[(i + 1) % n]
        if ((p[1] <= y && r[1] >= y) || (r[1] <= y && p[1] >= y)) {
          const x = p[1] === r[1] ? p[0] : p[0] + ((y - p[1]) * (r[0] - p[0])) / (r[1] - p[1])
          if (x < a) a = x
          if (x > b) b = x
          if (p[1] === r[1]) {
            if (r[0] < a) a = r[0]
            if (r[0] > b) b = r[0]
          }
        }
      }
      a = Math.max(0, Math.ceil(a))
      b = Math.min(cols - 1, Math.floor(b))
      for (let i = y * cols + a, e = y * cols + b; i <= e; i++) cur[i] = v
    }
  }

  function line(x0: number, y0: number, x1: number, y1: number, v: number, w: number) {
    // a stepped line, w pixels thick
    const lo = -6, hx = cols + 6, hy = rows + 6
    if ((x0 < lo && x1 < lo) || (x0 > hx && x1 > hx) || (y0 < lo && y1 < lo) || (y0 > hy && y1 > hy)) return
    for (let k = 0; k < 2; k++) {
      // bring each end in to the edge of the screen
      if (x0 < lo) { y0 += ((lo - x0) * (y1 - y0)) / (x1 - x0); x0 = lo }
      else if (x0 > hx) { y0 += ((hx - x0) * (y1 - y0)) / (x1 - x0); x0 = hx }
      if (y0 < lo) { x0 += ((lo - y0) * (x1 - x0)) / (y1 - y0); y0 = lo }
      else if (y0 > hy) { x0 += ((hy - y0) * (x1 - x0)) / (y1 - y0); y0 = hy }
      const sx0 = x0, sy0 = y0
      x0 = x1; y0 = y1; x1 = sx0; y1 = sy0
    }
    if (!isFinite(x0 + y0 + x1 + y1)) return
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1)
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, o = w >> 1
    let e = dx - dy
    for (let guard = dx + dy + 2; guard-- > 0; ) {
      for (let j = 0; j < w; j++) {
        const y = y0 + j - o
        if (y < 0 || y >= rows) continue
        for (let i = 0; i < w; i++) {
          const x = x0 + i - o
          if (x >= 0 && x < cols) cur[y * cols + x] = v
        }
      }
      if (x0 === x1 && y0 === y1) break
      const e2 = 2 * e
      if (e2 > -dy) { e -= dy; x0 += sx }
      if (e2 < dx) { e += dx; y0 += sy }
    }
  }

  const V = Array.from({ length: 8 }, () => [0, 0, 0])
  const P8: Pt[] = Array.from({ length: 8 }, () => [0, 0] as Pt)

  function block(c: Block, t: number) {
    const Z = c.z
    // turn about the upright, then tip toward the eye
    const a = t * TURN + c.ph, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(TILT), sb = Math.sin(TILT)
    const ax = [[ca, sa * sb, sa * cb], [0, cb, -sb], [-sa, ca * sb, ca * cb]]
    for (let i = 0; i < 8; i++) {
      const sx = i & 1 ? HALF : -HALF, sy = i & 2 ? HALF : -HALF, sz = i & 4 ? HALF : -HALF, v = V[i]
      v[0] = c.x + sx * ax[0][0] + sy * ax[1][0] + sz * ax[2][0]
      v[1] = c.y + sx * ax[0][1] + sy * ax[1][1] + sz * ax[2][1]
      v[2] = Z + sx * ax[0][2] + sy * ax[1][2] + sz * ax[2][2]
      if (v[2] < 0.3) return
      P8[i][0] = cols / 2 + (f * v[0]) / v[2] / cell
      P8[i][1] = rows / 2 - (f * v[1]) / v[2] / cell
    }
    let l = 1e9, r = -1e9, u = 1e9, d = -1e9
    for (const p of P8) {
      if (p[0] < l) l = p[0]
      if (p[0] > r) r = p[0]
      if (p[1] < u) u = p[1]
      if (p[1] > d) d = p[1]
    }
    if (r < 0 || l > cols || d < 0 || u > rows) return
    const far = Math.min(1, Math.max(0, 1 - (Z - ZN) / (ZF - ZN))), fog = Math.pow(far, FOG)
    const edge = Math.max(1, Math.round(TOP * fog)), w = Math.max(1, Math.min(4, Math.round((WEIGHT * f) / Z / cell)))
    const seen: Pt[][] = []
    for (const [k, s, idx] of FACES) {
      const n = ax[k], nx = n[0] * s, ny = n[1] * s, nz = n[2] * s
      if ((c.x + nx * HALF) * nx + (c.y + ny * HALF) * ny + (Z + nz * HALF) * nz >= 0) continue // turned away from the eye
      const L = Math.min(1, Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / 0.75) // lit from above and to the left
      const P = idx.map((i) => P8[i])
      fill(P, Math.round(edge * (0.05 + 0.5 * L)))
      seen.push(P)
    }
    for (const P of seen) for (let i = 0; i < 4; i++) line(P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1], edge, w)
  }

  function step(t: number) {
    const dt = last == null ? 0 : Math.min(0.2, Math.max(0, t - last))
    if (last == null) cz = t * SPEED
    last = t
    cz += dt * SPEED
    const tx = ptr.on ? (ptr.x / innerWidth - 0.5) * 2 : 0, ty = ptr.on ? (ptr.y / innerHeight - 0.5) * -2 : 0
    lean[0] += (tx - lean[0]) * 0.1
    lean[1] += (ty - lean[1]) * 0.1
    const camx = 0.5 * Math.sin(t * 0.21) + lean[0] * 1.4, camy = 0.35 * Math.sin(t * 0.17 + 1) + lean[1]
    const hw = innerWidth / 2 / f, hh = innerHeight / 2 / f, n = cols * rows
    const list: Block[] = []
    for (let m = Math.ceil((cz + ZN) / SP); m * SP - cz < ZF; m++) {
      const Z = m * SP - cz, nx = Math.ceil((hw * Z + 2) / SP), ny = Math.ceil((hh * Z + 2) / SP)
      for (let iy = -ny; iy <= ny; iy++)
        for (let ix = -nx; ix <= nx; ix++) {
          if (!ix && !iy) continue // the lane the eye flies down stays empty
          const x = ix * SP - camx, y = iy * SP - camy
          list.push({ x, y, z: Z, d: x * x + y * y + Z * Z, ph: ix * 0.55 + iy * 0.35 + m * 0.9 })
        }
    }
    list.sort((p, q) => q.d - p.d) // farthest first: nearer blocks are drawn over them
    const spare = hist.length > 2 * SPLIT ? hist.pop() : undefined
    cur = spare && spare.length === n ? spare : new Uint8Array(n)
    cur.fill(0)
    for (const c of list) block(c, t)
    for (let i = 0; i < n; i++) if (mask[i]) cur[i] *= GHOST
    hist.unshift(cur)
    for (let c = 0; c < 3; c++) {
      const h = hist[Math.min(hist.length - 1, c * SPLIT)], a = AK[c]
      for (let i = 0; i < n; i++) {
        const v = a[i] * DECAY
        a[i] = v > h[i] ? v : h[i]
      }
    }
  }

  function show() {
    if (!ctx || !img) return
    const d = img.data, n = cols * rows, A0 = AK[0], A1 = AK[1], A2 = AK[2]
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const a = A0[i], b = A1[i], c = A2[i]
      d[o] = a > GROUND[0] ? a : GROUND[0]
      d[o + 1] = b > GROUND[1] ? b : GROUND[1]
      d[o + 2] = c > GROUND[2] ? c : GROUND[2]
      d[o + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  }

  function draw(t: number) {
    if (!warm) {
      warm = true
      for (let k = 16; k > 0; k--) step(t - k / FPS)
    }
    step(t)
    show()
  }

  // ---- running it ----
  const freeze = new URLSearchParams(location.search).get("t")
  const fixed = freeze != null ? parseFloat(freeze) || 0 : matchMedia("(prefers-reduced-motion: reduce)").matches ? 3.2 : null
  let raf = 0, stopped = false, lastTs = 0, t0 = performance.now(), now = 0
  let w = innerWidth, h = innerHeight

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "mouse") { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true }
  }
  const onLeave = () => { ptr.on = false }
  const onResize = () => {
    if (innerWidth === w && innerHeight === h) return
    w = innerWidth
    h = innerHeight
    layout()
    draw(fixed != null ? fixed : now)
  }
  const tick = (ts: number) => {
    if (stopped) return
    raf = requestAnimationFrame(tick)
    if (document.hidden || ts - lastTs < 1000 / FPS) return
    lastTs = ts
    now = (ts - t0) / 1000
    draw(now)
  }

  layout()
  addEventListener("pointermove", onMove)
  document.addEventListener("pointerleave", onLeave)
  addEventListener("resize", onResize)
  // the words move when their font arrives or their box changes: dim under where they are now
  let ro: ResizeObserver | null = null
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => remask())
    for (const e of quiet()) ro.observe(e)
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!stopped) { remask(); if (fixed != null) { warm = false; hist = []; last = null; AK.forEach((a) => a.fill(0)); draw(fixed) } } })
  if (fixed != null) draw(fixed)
  else { t0 = performance.now(); raf = requestAnimationFrame(tick) }
  document.documentElement.dataset.drawn = "1"

  return () => {
    stopped = true
    cancelAnimationFrame(raf)
    removeEventListener("pointermove", onMove)
    document.removeEventListener("pointerleave", onLeave)
    removeEventListener("resize", onResize)
    if (ro) ro.disconnect()
  }
}
