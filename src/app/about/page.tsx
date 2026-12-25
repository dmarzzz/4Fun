import Link from "next/link"
import { plexMono } from "../../lib/fonts"
import "./about.css"

// The about page, in the first person. Same ground and face as the talks list (about.css).
// Top: the path and the contact links, one sentence, three goals each with its proof, and a ruled list of facts.
// Then the agent work, the open question, Flashbots, more work as rows, and a closing line. Verbs are exact and
// every fact comes from the piece it links to; other people are roles or organisations, never names.

const CLAIM = "I design systems for participants who will game every rule they are given."
export const metadata = {
  title: "dmarz/about",
  description: CLAIM,
}

type Out = { name: string; href: string }

// The opening, under the claim. A paragraph is a run of plain text and links. Its spine is the three goals in
// order (markets, intelligence, minds), each followed at once by its proof. The chains are my own list; each links
// to the piece of that chain's design that carries my name or my work, and Monad has no public piece.
const INTRO: (string | Out)[][] = [
  [
    "My goal was to help enable permissionless markets. I helped design seven chains: ",
    { name: "Ethereum", href: "https://ethresear.ch/t/state-lock-auctions-towards-collaborative-block-building/18558" },
    ", the ",
    { name: "OP Stack", href: "https://github.com/ethereum-optimism/design-docs/blob/main/protocol/external-block-production.md" },
    ", ",
    { name: "Unichain", href: "https://web.archive.org/web/2025/https://docs.unichain.org/whitepaper.pdf" },
    ", ",
    { name: "Base", href: "https://github.com/flashbots/rollup-boost/blob/main/specs/flashblocks.md" },
    ", ",
    { name: "World Chain", href: "https://world.org/blog/announcements/priority-blockspace-launches-for-13-million-humans-on-world-chain-mainnet" },
    ", Monad and ",
    { name: "pod", href: "https://hackmd.io/@dmarz/H12ZbejR3" },
    ". On a chain, the rule everyone tries to game is the order of transactions.",
  ],
  [
    "Then I wanted to unlock intelligence at scale. I build ",
    { name: "OpenSwarm", href: "https://github.com/dmarzzz/OpenSwarm" },
    ", an open-source runtime for experiments with many AI agents, and I study what agents do to rules. In one study, 180 agents ran businesses in 60 markets under an antitrust rule that counted firms. In 55 of the 60, the leading agent opened a second firm to dodge it.",
  ],
  ["Lastly I hope to free our minds of these prison walls, or skulls, at least that's what they call it."],
]

// Beside the opening: a label, then a number or a named thing.
const FACTS: { label: string; value: string }[] = [
  { label: "role", value: "technical research and product leader" },
  { label: "at Flashbots", value: "Head of L2 Product, then Protocol Team Lead" },
  { label: "shipped to mainnet", value: "Rollup-Boost on Unichain and World Chain, Flashblocks on Base" },
  { label: "OpenSwarm run", value: "50 agents, 3,039 model calls, replay matched" },
  { label: "talk to me about", value: "multi-agent evaluations, agent runtimes and sandboxes, mechanism design, confidential compute" },
  { label: "based", value: "New York" },
]

type Row = { name: string; line: string; out?: Out[] }
type Story = { tag: string; head: string; say: string[]; out: Out[] }

const OPENSWARM = "https://github.com/dmarzzz/OpenSwarm/blob/bc9164b9f72e634dcc4281f98c00a21a98b8a22b"

// Each part: a label, a heading that names the result or the thing, the account, and where to check it. A caveat
// sits inside its paragraph, never at the end of a part.
const STORIES: Story[] = [
  {
    tag: "AI agents",
    head: "Agents that follow a rule and defeat it",
    say: [
      "The market rule limited concentration by counting firms. The leading agents kept to it: each opened a second firm and split its output across both, and each new firm had the same owner as the first.",
      "A result like that depends on a record of who did what. OpenSwarm, my runtime for these experiments, runs each agent in its own small virtual machine, names it by the one socket it holds and records every input to the shared world, so a separate replay can reconstruct what happened.",
      "OpenSwarm is a development build and has not been audited. In the project's recorded run, 50 coding agents rebuilt a hidden map together over 3,039 model calls, and the replay matched.",
    ],
    out: [
      { name: "OpenSwarm", href: "https://github.com/dmarzzz/OpenSwarm" },
      { name: "the market study", href: `${OPENSWARM}/README.md#L51-L60` },
      { name: "the lab's findings", href: "https://www.swarmsafety.org" },
    ],
  },
  {
    tag: "the open question",
    head: "When another agent is worth its cost",
    say: [
      "On 22 paired coding tasks from CooperBench, one agent passed both features on 13 pairs. Two agents that could message each other passed 9, and two that could not passed 6.",
      "On a fixed set of independent projects, five workers passed 28, 38 and 38 of 43 features across three repetitions, against 21, 22 and 26 for one agent. The team used 2.4 times the estimated API cost and five times the worker time, so the gain is from splitting independent work with more resources and says nothing yet about communication. I study how agents divide work, what changes when they can talk to each other, and when adding another agent is worth the cost.",
      "I once heard research engineering described as making the edge of possible a reality.",
    ],
    out: [
      { name: "paired tasks", href: `${OPENSWARM}/README.md#L68-L76` },
      { name: "project teams", href: `${OPENSWARM}/src/docs/STATUS.md#L3-L12` },
      { name: "the adaptation", href: "https://github.com/dmarzzz/OpenSwarm/blob/main/src/docs/COOPERBENCH.md" },
    ],
  },
  {
    tag: "at Flashbots",
    head: "Rollup-Boost: outside block builders for OP Stack chains",
    say: [
      "I co-authored a design that lets operators of OP Stack chains change how their transactions get ordered without maintaining their own version of the network software. A sidecar, Rollup-Boost, asks an outside block builder for each block and keeps a local fallback.",
      "I also proposed a dry run: send the outside builder live requests and record how it responds while the existing system keeps producing the blocks, so an operator can measure a builder before trusting it with one. Rollup-Boost has that mode now.",
      "Rollup-Boost was designed with Uniswap Labs and OP Labs and first ran on Unichain. On World Chain, a builder from Tools for Humanity plugs into it to give verified humans priority block space during congestion.",
    ],
    out: [
      { name: "the design", href: "https://github.com/ethereum-optimism/design-docs/blob/main/protocol/external-block-production.md" },
      { name: "the dry-run proposal", href: "https://github.com/flashbots/rollup-boost/issues/82" },
      { name: "Rollup-Boost", href: "https://writings.flashbots.net/introducing-rollup-boost" },
      { name: "World Chain launch", href: "https://world.org/blog/announcements/priority-blockspace-launches-for-13-million-humans-on-world-chain-mainnet" },
    ],
  },
]

const MORE: Row[] = [
  {
    name: "Unichain",
    line: "I co-authored the whitepaper. In May 2025 Unichain became the first L2 to run Rollup-Boost with its block builder inside a trusted execution environment, hardware that isolates a computation from its host.",
    out: [
      { name: "whitepaper", href: "https://web.archive.org/web/2025/https://docs.unichain.org/whitepaper.pdf" },
      { name: "launch post", href: "https://writings.flashbots.net/unichain-mainnet" },
    ],
  },
  {
    name: "Flashblocks",
    line: "Partial blocks streamed from the block builder every 200 milliseconds, so a transaction gets an early confirmation before its block is finished. I added the spec to the Rollup-Boost repository.",
    out: [{ name: "spec", href: "https://github.com/flashbots/rollup-boost/blob/main/specs/flashblocks.md" }],
  },
  {
    name: "SUAVE",
    line: "I contributed to the specs for private computation in MEV applications.",
    out: [{ name: "specs", href: "https://github.com/flashbots/suave-specs" }],
  },
  {
    name: "Block building research",
    line: "Posts on state lock auctions and network anonymized mempools, and a talk on measurements from distributed block building in production.",
    out: [
      { name: "state lock auctions", href: "https://ethresear.ch/t/state-lock-auctions-towards-collaborative-block-building/18558" },
      { name: "mempools", href: "https://writings.flashbots.net/network-anonymized-mempools" },
      { name: "measurements", href: "https://youtu.be/T6mBqhHLu_U" },
    ],
  },
  {
    name: "ShadeNet",
    line: "Anonymous Tor egress for AI agents, with access gated by zero-knowledge proofs. A research preview on the Sepolia testnet, unaudited.",
    out: [{ name: "shadenet.xyz", href: "https://shadenet.xyz" }],
  },
  {
    name: "Moonshine",
    line: "A paper introducing a protocol for model distillation in which neither the teacher model nor the party doing the distillation has to be trusted. It pairs an attested training pipeline with distillation methods shown empirically to remove backdoors.",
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
  {
    name: "Talks",
    line: "29 talks, panels and workshops since 2023, including Devcon 7, ETHDenver and the Columbia CryptoEconomics Workshop.",
    out: [{ name: "talks", href: "/talks" }],
  },
  {
    name: "LOCALHOST",
    line: "I co-hosted New York's sovereign AI hackathon, November 2026.",
    out: [{ name: "localhostai.nyc", href: "https://localhostai.nyc" }],
  },
  {
    name: "Writing",
    line: "Specs, research notes and essays on markets, privacy and agents.",
    out: [{ name: "writings", href: "https://writings.dmarz.xyz" }],
  },
]

// The last paragraph of the page, above the links.
const CLOSE =
  "I'm a first-generation immigrant who wants to leave the world a better place than I found it. I'm also a performance artist. The character I play is a painter."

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

function Reach({ at }: { at: string }) {
  return (
    <p className={`ab-out ab-reach ${at}`}>
      {REACH.map((o) => (
        <Go key={o.href} o={o} />
      ))}
    </p>
  )
}

function Tale({ s }: { s: Story }) {
  return (
    <section className="ab-part">
      <h2 className="ab-head">
        <span className="ab-tag">{s.tag}</span>
        {s.head}
      </h2>
      <div className="ab-tale">
        <div className="ab-body">
          {s.say.map((p) => (
            <p className="ab-say" key={p}>
              {p}
            </p>
          ))}
        </div>
        <p className="ab-out ab-refs">
          {s.out.map((o) => (
            <Go key={o.href} o={o} />
          ))}
        </p>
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
          <Reach at="ab-reach-top" />
        </header>
        <main>
          <div className="ab-open">
            <h1 className="ab-claim">{CLAIM}</h1>
            <div className="ab-intro">
              {INTRO.map((bits, i) => (
                <p className="ab-lede" key={i}>
                  {bits.map((b) => (typeof b === "string" ? b : <Go key={b.href} o={b} />))}
                </p>
              ))}
            </div>
            <dl className="ab-facts">
              {FACTS.map((f) => (
                <div className="ab-fact" key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          {STORIES.map((s) => (
            <Tale key={s.head} s={s} />
          ))}
          <section className="ab-part">
            <h2 className="ab-head">More work</h2>
            <div className="ab-rows">
              {MORE.map((r) => (
                <div className="ab-row" key={r.name}>
                  <h3 className="ab-name">{r.name}</h3>
                  <p className="ab-line">{r.line}</p>
                  <p className="ab-out">{r.out?.map((o) => <Go key={o.href} o={o} />)}</p>
                </div>
              ))}
            </div>
          </section>
          <footer className="ab-end">
            <p className="ab-close">{CLOSE}</p>
            <Reach at="ab-reach-end" />
          </footer>
        </main>
      </div>
    </div>
  )
}
