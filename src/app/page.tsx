"use client"

// The home page: a 3 x 3 grid of turning ASCII cubes with the dmarz/ folder tree in the middle cell.
// The links are in src/components/FolderStructure.tsx.

import { useEffect, useState } from "react"
import CubeGrid from "../components/CubeGrid"
import FolderStructure from "../components/FolderStructure"

const CUBE_COLORS = ["#39FF14", "#17FFFF", "#CB0EFF", "#F73A8F"]

const FLOATERS = ["floater1.png", "floater2.png", "floater3.png", "floater4.png", "floater5.png", "floater6.png"]
const FLOAT_AFTER_MS = 100_000 // the two floating pictures only show up for someone who stays
const FLOAT_SWAP_MS = 50_000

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

const INNER_CUBE = [
  "   +--+",
  "  /   /|",
  " +---+ |",
  " |   | +",
  " |   |/",
  " +---+",
]

function pick(n: number) {
  return Math.floor(Math.random() * n)
}

export default function Home() {
  // One colour per visit, chosen in the browser: until then the cubes are drawn clear, so the page
  // never shows one colour and then jumps to another.
  const [textColor, setTextColor] = useState("transparent")
  const [floaters, setFloaters] = useState<[number, number] | null>(null)

  useEffect(() => {
    setTextColor(CUBE_COLORS[pick(CUBE_COLORS.length)])
  }, [])

  useEffect(() => {
    let swap: ReturnType<typeof setInterval> | undefined
    const start = setTimeout(() => {
      setFloaters([0, 1])
      swap = setInterval(() => setFloaters([pick(FLOATERS.length), pick(FLOATERS.length)]), FLOAT_SWAP_MS)
    }, FLOAT_AFTER_MS)
    return () => {
      clearTimeout(start)
      clearInterval(swap)
    }
  }, [])

  return (
    <main
      className="home-grid flex flex-row items-center justify-center h-screen w-full p-4 md:p-6 overflow-hidden"
      style={{ backgroundColor: "#000" }}
    >
      <CubeGrid
        width={3}
        height={3}
        centerComponent={<FolderStructure />}
        cube={CUBE}
        innerCube={INNER_CUBE}
        textColor={textColor}
      />
      {floaters &&
        floaters.map((n, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={`/${FLOATERS[n]}`} alt="" aria-hidden="true" className={`floating-image${i + 1}`} />
        ))}
    </main>
  )
}
