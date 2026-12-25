import Link from "next/link"
import { plexMono } from "../../lib/fonts"
import "./about.css"

// The about page. Same ground and face as the talks list (about.css).
//
// Top to bottom the page holds more as it goes: the path, one claim, one line, four labelled facts; then why the
// block building work carries over to agents; then the record, one row a piece of work, each row linking to where
// the work can be read or watched; then what comes next and how to reach him.
//
// Every fact in a row is taken from the piece it links to (a spec, a paper's author list, a repo's README, the
// organiser's page for a talk). Change a row only with its source open.

const CLAIM = "I build systems where parties that don't trust each other still get work done together."
const LEDE = "At Flashbots that meant block builders, rollups and traders. Now it means AI agents."

export const metadata = {
  title: "dmarz/about",
  description: CLAIM,
}

type Out = { name: string; href: string }
type Row = { name: string; line: string; out?: Out[] }

const FACTS: { label: string; value: string }[] = [
  { label: "now", value: "multi-agent systems, confidential compute, private infrastructure for agents" },
  { label: "at Flashbots", value: "Head of L2 Product, then Protocol Team Lead" },
  { label: "chains co-designed", value: "World Chain, OP Stack, Unichain, Ethereum" },
  { label: "based", value: "New York" },
]

const WHY =
  "MEV is what happens when automated actors with money on the line share one system: every rule gets tested by someone who profits from breaking it. Agents are now capable enough to do the same, so I bring the same tools: mechanism design, sandboxes that assume the agent is hostile, and hardware that proves what it ran."

const FLASHBOTS: Row[] = [
  {
    name: "L2 product line",
    line: "Led the work, with a team, that took Flashbots' rollup research to chains running it in production.",
  },
  {
    name: "Rollup-Boost",
    line: "Wrote the OP Stack design doc for external block production and the Rollup-Boost spec. It is the sidecar that lets a rollup take its blocks from outside builders.",
    out: [
      { name: "design doc", href: "https://github.com/ethereum-optimism/design-docs/blob/main/protocol/external-block-production.md" },
      { name: "Devcon talk", href: "https://www.youtube.com/watch?v=IYZiYFzIzKc" },
    ],
  },
  {
    name: "Unichain",
    line: "Co-author of the whitepaper. Unichain was the first L2 to run Rollup-Boost with a TEE block builder on mainnet, in May 2025.",
    out: [
      { name: "whitepaper", href: "https://web.archive.org/web/2025/https://docs.unichain.org/whitepaper.pdf" },
      { name: "launch post", href: "https://writings.flashbots.net/unichain-mainnet" },
    ],
  },
  {
    name: "Flashblocks",
    line: "Sub-second confirmations streamed from the block builder. I put the spec into Rollup-Boost, and it runs on Unichain.",
    out: [{ name: "spec", href: "https://github.com/flashbots/rollup-boost/blob/main/specs/flashblocks.md" }],
  },
  {
    name: "SUAVE",
    line: "Private computation for MEV applications: the specs, the open-source suave-geth release and the Toliman testnet.",
    out: [{ name: "specs", href: "https://github.com/flashbots/suave-specs" }],
  },
  {
    name: "Block building research",
    line: "State lock auctions, network anonymized mempools, and measurements from distributed block building in production.",
    out: [
      { name: "state lock auctions", href: "https://ethresear.ch/t/state-lock-auctions-towards-collaborative-block-building/18558" },
      { name: "mempools", href: "https://writings.flashbots.net/network-anonymized-mempools" },
      { name: "measurements", href: "https://youtu.be/T6mBqhHLu_U" },
    ],
  },
]

const AGENTS: Row[] = [
  {
    name: "OpenSwarm",
    line: "A runtime for many untrusted agents in one live world. In the recorded run, 50 coding agents each sat in their own Firecracker microVM with no network interface, and the score counted only after an independent replay reproduced it.",
    out: [{ name: "source", href: "https://github.com/dmarzzz/OpenSwarm" }],
  },
  {
    name: "Swarm Dynamics Lab",
    line: "Studies, run with two collaborators, of what breaks when many agents act together. Under an antitrust rule that counted firms, 55 of 60 market leaders opened a second firm to get around it.",
    out: [{ name: "findings", href: "https://www.swarmsafety.org" }],
  },
  {
    name: "When more agents help",
    line: "On 22 CooperBench task pairs rerun through OpenSwarm, one agent passed both features in 13 and two agents messaging each other in 9. A small sample, reported with its limits.",
    out: [{ name: "results", href: "https://github.com/dmarzzz/OpenSwarm#why-every-agent-is-assumed-hostile" }],
  },
  {
    name: "ShadeNet",
    line: "Anonymous Tor egress for AI agents, with access gated by zero-knowledge proofs. A research preview on the Sepolia testnet, unaudited.",
    out: [{ name: "shadenet.xyz", href: "https://shadenet.xyz" }],
  },
  {
    name: "Moonshine",
    line: "A protocol for model distillation in which neither the teacher model nor the party doing the distillation has to be trusted.",
    out: [
      { name: "paper", href: "https://verifiable-distillation-2539272697.vercel.app" },
      { name: "lineage proofs", href: "https://proof-of-distillation-lineage.vercel.app" },
    ],
  },
  {
    name: "zk payment channels",
    line: "A payment channel protocol with its unlinkability formalized and proved in Lean 4.",
    out: [{ name: "proofs", href: "https://github.com/dmarzzz/zk-payments-confetti" }],
  },
  {
    name: "Routerflow",
    line: "Measurements of the market for LLM inference: what it costs, how routers allocate it, and whether what a model serves changes with the hour.",
    out: [{ name: "routerflow.art", href: "https://routerflow.art" }],
  },
]

const PUBLIC: Row[] = [
  {
    name: "Talks",
    line: "29 talks, panels and workshops since 2023, including Devcon 7, ETHDenver and the Columbia CryptoEconomics Workshop.",
    out: [{ name: "talks", href: "/talks" }],
  },
  {
    name: "LOCALHOST",
    line: "Co-hosted New York's sovereign AI hackathon in November 2026.",
    out: [{ name: "localhostai.nyc", href: "https://localhostai.nyc" }],
  },
  {
    name: "Writing",
    line: "Specs, research notes and essays on markets, privacy and agents.",
    out: [{ name: "writings", href: "https://writings.dmarz.xyz" }],
  },
]

const NEXT = [
  "Research engineering, as I once heard it put, is making the edge of possible a reality.",
  "That is the work I want to own for large agent teams: the runtime, the environments and the mechanisms, built next to the people who train the models.",
  "The questions I care about are when another agent is worth its compute, which rules survive agents that profit from breaking them, and how agents with different owners work together without handing over their context, credentials or control.",
]

const REACH: Out[] = [
  { name: "contact", href: "https://hi.dmarz.xyz/contact" },
  { name: "x", href: "https://x.com/DistributedMarz" },
  { name: "github", href: "https://github.com/dmarzzz" },
]

const away = { target: "_blank", rel: "noopener noreferrer" }

function Go({ o }: { o: Out }) {
  return o.href.startsWith("/") ? (
    <Link href={o.href}>
      <b>{o.name}</b>
    </Link>
  ) : (
    <a href={o.href} {...away}>
      <b>{o.name}</b>
    </a>
  )
}

function Part({ head, rows }: { head: string; rows: Row[] }) {
  return (
    <section className="ab-part">
      <h2 className="ab-head">{head}</h2>
      <div className="ab-rows">
        {rows.map((r) => (
          <div className="ab-row" key={r.name}>
            <h3 className="ab-name">{r.name}</h3>
            <p className="ab-line">{r.line}</p>
            <p className="ab-out">{r.out?.map((o) => <Go key={o.href} o={o} />)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default function About() {
  return (
    <div className={`aboutpg ${plexMono.className}`}>
      <div className="ab-wrap">
        <header className="ab-top">
          <p className="ab-crumb">
            <Link href="/">dmarz/</Link>about
          </p>
        </header>
        <main>
          <h1 className="ab-claim">{CLAIM}</h1>
          <p className="ab-lede">{LEDE}</p>
          <dl className="ab-facts">
            {FACTS.map((f) => (
              <div className="ab-fact" key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <section className="ab-part">
            <h2 className="ab-head">why block building carries over to agents</h2>
            <p className="ab-say">{WHY}</p>
          </section>
          <Part head="shipped at Flashbots" rows={FLASHBOTS} />
          <Part head="built for agents, 2026" rows={AGENTS} />
          <Part head="in public" rows={PUBLIC} />
          <section className="ab-part">
            <h2 className="ab-head">what I want to build next</h2>
            {NEXT.map((p) => (
              <p className="ab-say" key={p}>
                {p}
              </p>
            ))}
            <p className="ab-out ab-reach">
              {REACH.map((o) => (
                <Go key={o.href} o={o} />
              ))}
            </p>
          </section>
        </main>
      </div>
    </div>
  )
}
