import Link from "next/link"
import { plexMono } from "../../lib/fonts"
import talks from "../../lib/talks.json"
import "./talks.css"

// The talks list, newest first, from src/lib/talks.json (title, event, date, place, kind, url).

export const metadata = {
  title: "dmarz/talks",
  description: "public talks",
}

type Talk = { title: string; event: string | null; date: string | null; place: string | null; kind: string | null; url: string | null }

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function day(d: string | null) {
  if (!d || d.length < 7) return ""
  const m = MONTHS[Number(d.slice(5, 7)) - 1]
  return d.length >= 10 ? `${m} ${Number(d.slice(8, 10))}` : m
}

function Row({ t }: { t: Talk }) {
  const cells = (
    <>
      <span className="tk-date">{day(t.date)}</span>
      <span className="tk-title">
        <b>{t.title}</b>
        <span className="tk-event">{[t.event, t.place].filter(Boolean).join(", ")}</span>
      </span>
      <span className="tk-kind">{t.kind}</span>
    </>
  )
  return t.url ? (
    <a className="tk-row" href={t.url} target="_blank" rel="noopener noreferrer">
      {cells}
    </a>
  ) : (
    <div className="tk-row">{cells}</div>
  )
}

export default function Talks() {
  const years: { year: string; rows: Talk[] }[] = []
  for (const t of talks as Talk[]) {
    const year = (t.date || "").slice(0, 4) || "undated"
    const last = years[years.length - 1]
    if (last && last.year === year) last.rows.push(t)
    else years.push({ year, rows: [t] })
  }
  return (
    <div className={`talks ${plexMono.className}`}>
      <p className="tk-crumb">
        <Link href="/">dmarz/</Link>talks
      </p>
      <main className="tk-list">
        {years.map((y) => (
          <section key={y.year}>
            <h2 className="tk-year">{y.year}</h2>
            {y.rows.map((t) => (
              <Row key={`${t.date}-${t.title}-${t.event}`} t={t} />
            ))}
          </section>
        ))}
      </main>
    </div>
  )
}
