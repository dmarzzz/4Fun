"use client"

// What moves on the talks page. The page reads the same without it.
//
// 1. Focus: each pick's frame starts as its 16 x 9 mosaic and, once it is on screen, steps down through finer
//    mosaics to the photograph. Once per visit, the three a beat apart.
// 2. Scrub (mouse only): moving across a pick's frame moves through the recording. The stills come from one sheet
//    per talk, fetched the first time the pointer arrives. The clock shows where in the talk you are, and for a
//    YouTube recording a click opens it at that second.
// 3. The strip of months: pointing at a square names its talk in the readout and marks the talk below; a click
//    scrolls to it. Pointing at a talk marks its square.

import { useEffect } from "react"

const STEPS = [16, 24, 40, 64, 104, 176] // mosaic widths on the way to sharp
const STEP_MS = 85
const BEAT_MS = 150

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

export function TalksLive() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".talks")
    if (!root) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const undo: (() => void)[] = []
    const timers = new Set<number>()
    const later = (f: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        f()
      }, ms)
      timers.add(id)
    }
    undo.push(() => timers.forEach((id) => window.clearTimeout(id)))
    const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, f: (e: HTMLElementEventMap[K]) => void) => {
      el.addEventListener(type, f)
      undo.push(() => el.removeEventListener(type, f))
    }

    const shots = Array.from(root.querySelectorAll<HTMLAnchorElement>(".tk-shot"))
    root.classList.add("is-js") // from here a frame stays a mosaic until it has been seen (talks.css)

    // 1. focus
    const focus = (shot: HTMLAnchorElement, wait: number) => {
      const img = shot.querySelector<HTMLImageElement>(".tk-frame")
      const pic = shot.querySelector<HTMLElement>(".tk-pic")
      if (!img || !pic) return
      const run = () => {
        const w = img.naturalWidth
        const h = img.naturalHeight
        const canvas = document.createElement("canvas")
        const small = document.createElement("canvas")
        const g = canvas.getContext("2d")
        const sg = small.getContext("2d")
        if (calm || !w || !g || !sg) {
          shot.classList.add("is-sharp")
          return
        }
        canvas.className = "tk-dev"
        canvas.width = w
        canvas.height = h
        g.imageSmoothingEnabled = false
        let i = 0
        const step = () => {
          if (i >= STEPS.length) {
            shot.classList.add("is-sharp")
            later(() => canvas.remove(), 260)
            return
          }
          const n = STEPS[i++]
          const m = Math.max(1, Math.round((n * h) / w))
          small.width = n
          small.height = m
          sg.drawImage(img, 0, 0, n, m)
          g.drawImage(small, 0, 0, n, m, 0, 0, w, h)
          later(step, STEP_MS)
        }
        step()
        pic.appendChild(canvas)
      }
      const go = () => later(run, wait)
      if (img.complete) go()
      else {
        img.addEventListener("load", go, { once: true })
        img.addEventListener("error", () => shot.classList.add("is-sharp"), { once: true })
      }
    }
    if ("IntersectionObserver" in window) {
      const seen = new IntersectionObserver(
        (entries) => {
          let k = 0
          for (const e of entries) {
            if (!e.isIntersecting) continue
            seen.unobserve(e.target)
            focus(e.target as HTMLAnchorElement, 200 + BEAT_MS * k++)
          }
        },
        { threshold: 0.3 }
      )
      shots.forEach((s) => seen.observe(s))
      undo.push(() => seen.disconnect())
    } else shots.forEach((s) => s.classList.add("is-sharp"))

    // 2. scrub
    for (const shot of shots) {
      const src = shot.dataset.strip
      const n = Number(shot.dataset.frames)
      const cols = Number(shot.dataset.cols)
      const span = Number(shot.dataset.span)
      const t0 = Number(shot.dataset.t0) || 0
      const layer = shot.querySelector<HTMLElement>(".tk-strip")
      const time = shot.querySelector<HTMLElement>(".tk-time")
      const bar = shot.querySelector<HTMLElement>(".tk-bar")
      if (!src || !n || !cols || !span || !layer || !time || !bar) continue
      const rows = Math.ceil(n / cols)
      const home = shot.href
      const tube = /youtu\.?be/.test(home)
      let ready = false
      let asked = false
      let last = -1
      const fetchSheet = () => {
        if (asked) return
        asked = true
        const sheet = new Image()
        sheet.onload = () => {
          layer.style.backgroundImage = `url(${src})`
          layer.style.backgroundSize = `${cols * 100}% ${rows * 100}%`
          ready = true
        }
        sheet.src = src
      }
      on(shot, "pointermove", (e) => {
        if (e.pointerType !== "mouse") return
        fetchSheet()
        const r = shot.getBoundingClientRect()
        const f = Math.min(0.9999, Math.max(0, (e.clientX - r.left) / r.width))
        const i = Math.floor(f * n)
        const at = span * f
        bar.style.transform = `scaleX(${f})`
        time.textContent = clock(at)
        shot.classList.add("is-scrub")
        if (ready) {
          if (i !== last) {
            layer.style.backgroundPosition = `${cols > 1 ? ((i % cols) / (cols - 1)) * 100 : 0}% ${rows > 1 ? (Math.floor(i / cols) / (rows - 1)) * 100 : 0}%`
            last = i
          }
          shot.classList.add("is-live")
        }
        if (tube) {
          const u = new URL(home)
          u.searchParams.set("t", String(Math.floor(t0 + at)))
          shot.href = u.toString()
        }
      })
      on(shot, "pointerleave", () => {
        shot.classList.remove("is-scrub", "is-live")
        shot.href = home
        last = -1
      })
    }

    // 3. the strip of months
    const readout = root.querySelector<HTMLElement>(".tk-readout")
    const cells = Array.from(root.querySelectorAll<HTMLElement>(".tk-span i"))
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    if (readout && fine) {
      const restText = readout.dataset.rest || readout.textContent || ""
      for (const cell of cells) {
        const target = document.getElementById(cell.dataset.for || "")
        if (!target) continue
        on(cell, "pointerenter", () => {
          readout.textContent = cell.dataset.label || ""
          readout.classList.add("is-on")
          target.classList.add("is-lit")
        })
        on(cell, "pointerleave", () => {
          readout.textContent = restText
          readout.classList.remove("is-on")
          target.classList.remove("is-lit")
        })
        on(cell, "click", () => {
          // the page moves under the pointer, so the talk keeps its mark for a moment after it arrives
          target.classList.add("is-mark")
          later(() => target.classList.remove("is-mark"), 2400)
          target.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" })
        })
        on(target, "pointerenter", () => cell.classList.add("is-lit"))
        on(target, "pointerleave", () => cell.classList.remove("is-lit"))
      }
      root.classList.add("is-wired")
    }

    return () => undo.forEach((f) => f())
  }, [])
  return null
}
