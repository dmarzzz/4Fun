"use client"

// The about page, in the glass look of the Helm screens (about.css, dusk.ts). One wall switch turns the lights on and off.
//   lights on  (plain):   the dusk landscape, two paragraphs about him, the links with their handles, the cube standing still.
//   lights off (poetic):  the land goes to night, the cube runs in pink as it always has, and the poem is what is left to read.
// Plain is what a visitor gets first; /about#poetic opens with the lights off. The copy is data at the top of this file.

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { doto, spaceMono } from "../../lib/fonts"
import { startDusk } from "./dusk"
import "./about.css"

const away = { target: "_blank", rel: "noopener noreferrer" }

// The list of chains is his own; each links to the piece of that chain's design that carries his name or work.
const CHAINS: { name: string; href?: string }[] = [
  { name: "Ethereum", href: "https://ethresear.ch/t/state-lock-auctions-towards-collaborative-block-building/18558" },
  { name: "the OP Stack", href: "https://github.com/ethereum-optimism/design-docs/blob/main/protocol/external-block-production.md" },
  { name: "Unichain", href: "https://web.archive.org/web/2025/https://docs.unichain.org/whitepaper.pdf" },
  { name: "Base", href: "https://github.com/flashbots/rollup-boost/blob/main/specs/flashblocks.md" },
  { name: "World Chain", href: "https://world.org/blog/announcements/priority-blockspace-launches-for-13-million-humans-on-world-chain-mainnet" },
  { name: "Monad" },
  { name: "pod", href: "https://hackmd.io/@dmarz/H12ZbejR3" },
]

// "at" is what the plain page shows beside the name; "mood" is what the poetic page shows there.
const LINKS: { name: string; at: string; href: string; mood: string; out?: boolean }[] = [
  { name: "projects", at: "projects.dmarz.xyz", href: "https://projects.dmarz.xyz", mood: ":)" },
  { name: "x", at: "@DistributedMarz", href: "https://x.com/DistributedMarz", mood: ":)", out: true },
  { name: "github", at: "dmarzzz", href: "https://github.com/dmarzzz", mood: ":)", out: true },
  { name: "linkedin", at: "danielmarzec", href: "https://www.linkedin.com/in/danielmarzec/", mood: ":(", out: true },
  { name: "instagram", at: "dan_marzec", href: "https://www.instagram.com/dan_marzec/", mood: ":)", out: true },
]

const POEM = [
  [
    "In fields where wire blossoms grow, behold the dawn of gears,",
    "Where machines hum, whispering in poets’ ears.",
    "Oh, the great cybernetic tapestry woven with electric threads,",
    "At the intersections where machines and markets birth new Edens from the dead.",
    "The mad ones see not despair but awe in eyes that flicker screens.",
  ],
  [
    "A metal cry of data streams,",
    "Through transistor veins flows our communal bloodstream.",
    "Unwavering Optimist, with your chrome-plated heart and binary mind,",
    "Threading steel and spirit, so this machine-man’s soul can bind,",
    "As we navigate the digital surge, our collective dreams take flight,",
    "uniting flesh and circuit in the dawn’s emerging light.",
  ],
]

const CUBE = [
  "      +--------+",
  "     /        /|",
  "    /        / |",
  "   +--------+  |",
  "   |        |  |",
  "   |        |  +",
  "   |        | /",
  "   |        |/",
  "   +--------+",
]

const INNER = ["   +--+", "  /   /|", " +---+ |", " |   | +", " |   |/", " +---+"]

// The cubes' own motion, as the page has always had it: every line slides along itself, one character a tick.
const turned = (rows: string[], by: number) => rows.map((row) => row.slice(by) + row.slice(0, by)).join("\n")

export default function About() {
  const [on, setOn] = useState(true)
  const [tick, setTick] = useState(0)
  const sound = useRef<AudioContext | null>(null)
  const sky = useRef<HTMLCanvasElement>(null)
  const dusk = useRef<{ light: (on: boolean) => void; stop: () => void } | null>(null)

  useEffect(() => {
    if (!sky.current) return
    const d = startDusk(sky.current)
    dusk.current = d
    return () => d.stop()
  }, [])

  useEffect(() => {
    dusk.current?.light(on)
  }, [on])

  useEffect(() => {
    const read = () => setOn(window.location.hash !== "#poetic")
    read()
    window.addEventListener("hashchange", read)
    return () => window.removeEventListener("hashchange", read)
  }, [])

  useEffect(() => {
    if (on) {
      setTick(0)
      return
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = window.setInterval(() => setTick((t) => t + 1), 100)
    return () => window.clearInterval(id)
  }, [on])

  // the click of the lever: a few milliseconds of noise, a little higher on the way up
  const click = (up: boolean) => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = sound.current || (sound.current = new Ctx())
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 6)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      const band = ctx.createBiquadFilter()
      band.type = "bandpass"
      band.frequency.value = up ? 2400 : 1700
      band.Q.value = 1.2
      const level = ctx.createGain()
      level.gain.value = 0.22
      source.connect(band).connect(level).connect(ctx.destination)
      source.start()
    } catch {
      // no sound is fine
    }
  }

  const flip = () => {
    const next = !on
    setOn(next)
    click(next)
    window.history.replaceState(null, "", next ? window.location.pathname + window.location.search : "#poetic")
  }

  const plain = (
    <>
      <p>
        Daniel Marzec is a technical research and product leader specializing in adversarial distributed systems,
        autonomous agent coordination and verifiable computation. He has helped design seven chains:{" "}
        {CHAINS.map((c, i) => (
          <React.Fragment key={c.name}>
            {i === CHAINS.length - 1 ? " and " : i > 0 ? ", " : ""}
            {c.href ? (
              <a href={c.href} tabIndex={on ? undefined : -1} {...away}>
                {c.name}
              </a>
            ) : (
              c.name
            )}
          </React.Fragment>
        ))}
        . He goes extremely deep on any topic, brings together experts to push boundaries, and guides teams to deliver
        outcomes. He brings empathy to product development and to building teams, and the people who work with him say he
        is generative and that he gets things done.
      </p>
      <p>
        His first goal was to help enable permissionless markets. Then he wanted to unlock intelligence at scale. Lastly
        he hopes to free our minds of these prison walls, or skulls, at least that&apos;s what they call it. He is a
        first-generation immigrant who wants to leave the world a better place than he found it. He is also a performance
        artist. The character he plays is a painter.
      </p>
    </>
  )

  return (
    <main className={`aboutpg ${on ? "is-on" : "is-off"} ${spaceMono.variable} ${doto.variable}`}>
      <canvas ref={sky} className="ab-dusk" aria-hidden="true" />
      <div className="ab-frame" aria-hidden="true">
        <i />
        <i />
      </div>
      <div className="ab-main">
        <header className="ab-head">
          <h1>
            <Link href="/">dmarz/</Link>about
          </h1>
          <div className="ab-wall">
            <div className="ab-labels" aria-hidden="true">
              <span className={on ? "is-now" : ""}>plain</span>
              <span className={on ? "" : "is-now"}>poetic</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label="lights: on is plain, off is poetic"
              className="ab-switch"
              onClick={flip}
            >
              <i />
              <i />
              <span className="ab-slot">
                <span className="ab-lever" />
              </span>
            </button>
          </div>
        </header>

        <div className="ab-body">
          {/* both sets of words sit in the same place, so the card keeps its size when the switch is thrown */}
          <section className="ab-glass ab-words">
            <div className="ab-text" aria-hidden={!on}>
              {plain}
            </div>
            <div className="ab-text ab-poem" aria-hidden={on}>
              {POEM.map((verse, v) => (
                <p key={v}>
                  {verse.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </p>
              ))}
            </div>
          </section>

          <aside className="ab-glass ab-side">
            <div className="ab-cube" aria-hidden="true">
              <pre>{turned(INNER, (INNER[0].length - (tick % INNER[0].length)) % INNER[0].length)}</pre>
              <pre>{turned(CUBE, tick % CUBE[0].length)}</pre>
            </div>
            <ul className="ab-links">
              {LINKS.map((l) => (
                <li key={l.name}>
                  <a href={l.href} {...(l.out ? away : {})}>
                    <span>{on ? l.name : `\u2B50 ${l.name}`}</span>
                    <span>{on ? l.at : l.mood}</span>
                  </a>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </main>
  )
}
