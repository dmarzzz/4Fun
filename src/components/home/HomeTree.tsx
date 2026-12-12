"use client"

// The home page: the dmarz/ folder tree over a flight through tumbling blocks (tumble.ts). Folders are plain names;
// the links out sit under socials/, each with its company's mark. To add an entry, add it to PAGES or OUT.

import { useEffect, useRef } from "react"
import Link from "next/link"
import { plexMono } from "../../lib/fonts"
import { startCube } from "./cube"
import { LOGOS } from "./logos"
import { startTumble } from "./tumble"
import "./home.css"

const OUT = [
  { name: "x", href: "https://x.com/DistributedMarz" },
  { name: "instagram", href: "https://www.instagram.com/dmarzzzzzz/" },
  { name: "github", href: "https://github.com/dmarzzz" },
]

type Entry = { name: string; href?: string; kids?: { name: string; href: string }[] }

// A folder with no href is only a heading for the links under it.
const PAGES: Entry[] = [
  { name: "about", href: "/about" },
  { name: "socials", kids: OUT },
  { name: "writings", href: "https://writings.dmarz.xyz" },
  { name: "visual", href: "https://visual.dmarz.xyz" },
  { name: "talks", href: "/talks" },
  { name: "contact", href: "https://hi.dmarz.xyz/contact" },
]

function Mark({ name }: { name: string }) {
  return (
    <svg className="hm-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d={LOGOS[name]} />
    </svg>
  )
}

export function HomeTree() {
  const field = useRef<HTMLCanvasElement>(null)
  const cube = useRef<HTMLCanvasElement>(null)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    const f = field.current, c = cube.current, n = nav.current
    if (!f || !c || !n) return
    const stopField = startTumble(f, () => [n])
    const stopCube = startCube(c, n)
    return () => {
      stopField()
      stopCube()
    }
  }, [])

  return (
    <div className={`home ${plexMono.className}`}>
      <canvas className="hm-field" ref={field} aria-hidden="true" />
      <main>
        <nav className="hm-tree" aria-label="pages" ref={nav}>
          <div className="hm-root">
            <canvas className="hm-cube" ref={cube} width={40} height={40} aria-hidden="true" />
            <span>dmarz/</span>
          </div>
          <ul>
            {PAGES.map((p) => (
              <li key={p.name}>
                {!p.href ? (
                  <span className="hm-dir">
                    <b>{p.name}/</b>
                  </span>
                ) : p.href.startsWith("/") ? (
                  <Link href={p.href}>
                    <b>{p.name}/</b>
                  </Link>
                ) : (
                  <a href={p.href}>
                    <b>{p.name}/</b>
                  </a>
                )}
                {p.kids && (
                  <ul className="hm-kids">
                    {p.kids.map((k) => (
                      <li key={k.name}>
                        <a href={k.href} target="_blank" rel="noopener noreferrer">
                          <b>
                            <Mark name={k.name} />
                            {k.name}
                          </b>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  )
}
