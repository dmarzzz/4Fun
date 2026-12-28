"use client"

// The about page. One wall switch turns the lights on and off.
//   lights on  (plain):   paper and ink. Two paragraphs about him, the links as plain names, the cubes standing still
//                         like a sign that is switched off.
//   lights off (poetic):  the room goes black, the cubes run in pink as they always have, and the poem is what is left to read.
// Plain is what a visitor gets first; /about#poetic opens with the lights off. The copy is data at the top of this file.

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { plexMono } from "../../lib/fonts"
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

const LINKS: { name: string; href: string; mood: string; out?: boolean }[] = [
  { name: "projects", href: "https://projects.dmarz.xyz", mood: ":)" },
  { name: "x", href: "https://x.com/DistributedMarz", mood: ":)", out: true },
  { name: "github", href: "https://github.com/dmarzzz", mood: ":)", out: true },
  { name: "linkedin", href: "https://www.linkedin.com/in/danielmarzec/", mood: ":(", out: true },
  { name: "instagram", href: "https://www.instagram.com/dan_marzec/", mood: ":)", out: true },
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

  return (
    <main className={`aboutpg ${on ? "is-on" : "is-off"} ${plexMono.className}`}>
      <div className="ab-wrap">
        <div className="ab-top">
          <p className="ab-crumb">
            <Link href="/">dmarz/</Link>about
          </p>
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
        </div>

        <div className="ab-cubes" aria-hidden="true">
          {[0, 1, 2].map((n) => (
            <div className="ab-cube" key={n}>
              <pre>{turned(INNER, (INNER[0].length - (tick % INNER[0].length)) % INNER[0].length)}</pre>
              <pre>{turned(CUBE, tick % CUBE[0].length)}</pre>
            </div>
          ))}
        </div>

        {on ? (
          <div className="ab-text" key="plain">
            <p>
              Daniel Marzec is a technical research and product leader specializing in adversarial distributed systems,
              autonomous agent coordination and verifiable computation. He has helped design seven chains:{" "}
              {CHAINS.map((c, i) => (
                <React.Fragment key={c.name}>
                  {i === CHAINS.length - 1 ? " and " : i > 0 ? ", " : ""}
                  {c.href ? (
                    <a href={c.href} {...away}>
                      {c.name}
                    </a>
                  ) : (
                    c.name
                  )}
                </React.Fragment>
              ))}
              . The chains were for his first goal, to help enable permissionless markets. His second, and his work now,
              is to unlock intelligence at scale. The last is to free our minds of these prison walls, or skulls, at
              least that&apos;s what they call it.
            </p>
            <p>
              He goes deep on a problem, brings together the people who know it best, and works with them until it
              ships. He cares about the people he builds for and the people he builds with. The people who work with him
              call him generative and say he gets things done. He is a first-generation immigrant who wants to leave the
              world better than he found it. He is also a performance artist. The character he plays is a painter.
            </p>
          </div>
        ) : (
          <div className="ab-text ab-poem" key="poetic">
            {POEM.map((verse, v) => (
              <p key={v}>
                {verse.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </p>
            ))}
          </div>
        )}

        <ul className="ab-links">
          {LINKS.map((l) => (
            <li key={l.name}>
              <a href={l.href} {...(l.out ? away : {})}>
                {on ? l.name : `\u2B50 ${l.name} ${l.mood}`}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
