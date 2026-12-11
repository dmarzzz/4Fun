import Link from "next/link"
import { plexMono } from "../../lib/fonts"
import talks from "../../lib/talks.json"
import "./talks.css"

// The talks page, from src/lib/talks.json (title, event, date, place, kind, url).
// A talk with "pick" (1, 2, 3) is shown first, in that order, with a frame of the talk ("img",
// "w", "h"), where it was given stamped on the frame ("venue", and its mark "logo", "lw", "lh"
// when there is one), its length ("mins"), a note on what it covers ("note") and a link to the
// slides ("slides").
// Every other talk is a row in the list below, newest first, with a small mosaic of the video
// ("thumb", written by scripts/talk-thumbs.py).

export const metadata = {
  title: "dmarz/talks",
  description: "public talks",
}

type Talk = {
  title: string
  event: string | null
  date: string | null
  place: string | null
  kind: string | null
  url: string | null
  thumb?: string
  pick?: number
  img?: string
  w?: number
  h?: number
  venue?: string
  logo?: string
  lw?: number
  lh?: number
  mins?: number
  note?: string
  slides?: string
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function day(d: string | null) {
  if (!d || d.length < 7) return ""
  const m = MONTHS[Number(d.slice(5, 7)) - 1]
  return d.length >= 10 ? `${m} ${Number(d.slice(8, 10))}` : m
}

function month(d: string | null) {
  if (!d || d.length < 7) return (d || "").slice(0, 4)
  return `${MONTHS[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`
}

const out = { target: "_blank", rel: "noopener noreferrer" }

function Pick({ t }: { t: Talk }) {
  const facts = [t.event, month(t.date), t.mins ? `${t.mins} min` : null].filter(Boolean)
  return (
    <article className="tk-pick">
      {t.img && t.url && (
        <a className="tk-shot" href={t.url} {...out} tabIndex={-1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="tk-frame" src={t.img} alt="" width={t.w} height={t.h} />
          {t.venue && (
            <span className="tk-venue">
              {t.logo && t.lw && t.lh ? (
                // the mark's width follows its shape, so a long wordmark and a compact one weigh the same
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.logo} alt={t.venue} width={t.lw} height={t.lh} style={{ width: `${Math.round(27 * Math.sqrt(t.lw / t.lh))}%` }} />
              ) : (
                t.venue
              )}
            </span>
          )}
        </a>
      )}
      <div className="tk-body">
        <h3 className="tk-name">
          {t.url ? (
            <a href={t.url} {...out}>
              <b>{t.title}</b>
            </a>
          ) : (
            <b>{t.title}</b>
          )}
        </h3>
        <p className="tk-facts">
          {facts.map((f, i) => (
            <span key={i}>{i < facts.length - 1 ? `${f} / ` : f}</span>
          ))}
        </p>
        {t.note && <p className="tk-note">{t.note}</p>}
        <p className="tk-links">
          {t.url && (
            <a href={t.url} {...out}>
              <b>watch</b>
            </a>
          )}
          {t.slides && (
            <a href={t.slides} {...out}>
              <b>slides</b>
            </a>
          )}
        </p>
      </div>
    </article>
  )
}

function Row({ t }: { t: Talk }) {
  const cells = (
    <>
      <span className="tk-date">{day(t.date)}</span>
      <span className="tk-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.thumb && <img src={t.thumb} alt="" width={64} height={36} loading="lazy" />}
      </span>
      <span className="tk-title">
        <b>{t.title}</b>
        <span className="tk-event">{[t.event, t.place].filter(Boolean).join(", ")}</span>
      </span>
      <span className="tk-kind">{t.kind}</span>
    </>
  )
  return t.url ? (
    <a className="tk-row" href={t.url} {...out}>
      {cells}
    </a>
  ) : (
    <div className="tk-row">{cells}</div>
  )
}

export default function Talks() {
  const all = talks as Talk[]
  const picks = all.filter((t) => t.pick).sort((a, b) => (a.pick || 0) - (b.pick || 0))
  const years: { year: string; rows: Talk[] }[] = []
  for (const t of all) {
    if (t.pick) continue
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
        {picks.length > 0 && (
          <section className="tk-picks">
            <h2 className="tk-head">start here</h2>
            {picks.map((t) => (
              <Pick key={`${t.date}-${t.title}`} t={t} />
            ))}
          </section>
        )}
        <section className="tk-rest">
          <h2 className="tk-head">everything else</h2>
          <p className="tk-aside">A lot of these I wrote up the night before, at a hacker house. Not that serious.</p>
          {years.map((y) => (
            <section key={y.year}>
              <h3 className="tk-year">{y.year}</h3>
              {y.rows.map((t) => (
                <Row key={`${t.date}-${t.title}-${t.event}`} t={t} />
              ))}
            </section>
          ))}
        </section>
      </main>
    </div>
  )
}
