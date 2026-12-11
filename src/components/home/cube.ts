// The small wire cube beside the name. It is drawn three times, a few frames apart, in red, green and blue light:
// turning slowly it is almost one white cube; while the pointer or the keyboard is on a row of the tree it spins up
// and comes apart into colour, as the blocks behind it do. The page blends its black square away (home.css).

export function startCube(cv: HTMLCanvasElement, nav: HTMLElement): () => void {
  const cx = cv.getContext("2d")
  if (!cx) return () => {}
  const hist: number[] = []
  let ang = 0.7, spin = 0.5, last = 0, prev = 0, raf = 0, stopped = false

  function edges(a: number, s: number) {
    if (!cx) return
    const b = 0.6, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), r = s * 0.3
    const P: [number, number][] = []
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, x1 = x * ca + z * sa, z1 = -x * sa + z * ca
      P.push([s / 2 + x1 * r, s / 2 - (y * cb - z1 * sb) * r])
    }
    cx.beginPath()
    for (let i = 0; i < 8; i++)
      for (const d of [1, 2, 4])
        if (!(i & d)) {
          cx.moveTo(P[i][0], P[i][1])
          cx.lineTo(P[i | d][0], P[i | d][1])
        }
    cx.stroke()
  }

  function draw(ts: number) {
    if (!cx) return
    const dpr = Math.min(3, devicePixelRatio || 1), s = cv.clientWidth
    if (!s) return
    const px = Math.round(s * dpr)
    if (cv.width !== px) cv.width = cv.height = px
    const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000))
    last = ts
    const hot = !!nav.querySelector("a:hover, a:focus-visible")
    spin += ((hot ? 9 : 0.5) - spin) * 0.1
    ang += dt * spin
    hist.unshift(ang)
    if (hist.length > 7) hist.pop()
    cx.setTransform(dpr, 0, 0, dpr, 0, 0)
    cx.globalCompositeOperation = "source-over"
    cx.fillStyle = "#000"
    cx.fillRect(0, 0, s, s)
    cx.globalCompositeOperation = "lighter"
    cx.lineWidth = Math.max(1.25, s / 18)
    cx.lineJoin = "round"
    ;["#ff0000", "#00ff00", "#0000ff"].forEach((c, i) => {
      cx.strokeStyle = c
      edges(hist[Math.min(hist.length - 1, i * 3)], s)
    })
  }

  const freeze = new URLSearchParams(location.search).get("t")
  if (freeze != null || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    ang = 0.7 + (parseFloat(freeze || "0") || 0) * 0.5
    raf = requestAnimationFrame(() => draw(0))
  } else {
    const tick = (ts: number) => {
      if (stopped) return
      raf = requestAnimationFrame(tick)
      if (ts - prev < 33) return
      prev = ts
      draw(ts)
    }
    raf = requestAnimationFrame(tick)
  }
  return () => {
    stopped = true
    cancelAnimationFrame(raf)
  }
}
