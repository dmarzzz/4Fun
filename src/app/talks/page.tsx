import type { CSSProperties } from "react"
import Link from "next/link"
import { plexMono } from "../../lib/fonts"
import talks from "../../lib/talks.json"
import { TalksLive } from "./TalksLive"
import "./talks.css"

// The talks page, from src/lib/talks.json (title, event, date, place, kind, url).
//
// Top: every talk as one square on a strip of months, oldest on the left. Bright squares are the three picks,
// hollow ones have no recording. Pointing at a square names the talk; a click goes to it (TalksLive.tsx).
//
// A talk with "pick" (1, 2, 3) is shown first, in that order: a frame of the talk in black and white ("img", "w",
// "h") with where it was given on the frame ("venue", and its mark "logo", "lw", "lh" when there is one), then
// the record (event, place, date and "mins"), a note ("note") and the links ("slides"). The frame arrives as a
// 16 x 9 mosaic (the same file name ending .m.png) and comes into focus. With a mouse it also scrubs: "strip" is
// a sheet of "frames" stills, "cols" to a row, taken evenly over "span" seconds of the recording from "t0".
//
// Every other talk is a row under its year, newest first, with a small grey still of the video ("thumb", written
// by scripts/talk-thumbs.py).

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
  proxy?: boolean
  strip?: string
  frames?: number
  cols?: number
  t0?: number
  span?: number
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

function Pick({ t, id }: { t: Talk; id: string }) {
  return (
    <article className="tk-pick" id={id}>
      {t.img && t.url && (
        <a
          className="tk-shot"
          href={t.url}
          {...out}
          tabIndex={-1}
          data-strip={t.strip}
          data-frames={t.frames}
          data-cols={t.cols}
          data-t0={t.t0}
          data-span={t.span}
        >
          <span className="tk-pic" style={{ "--m": `url(${t.img.replace(/\.jpg$/, ".m.png")})` } as CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="tk-frame" src={t.img} alt="" width={t.w} height={t.h} />
            <span className="tk-strip" />
          </span>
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
          <span className="tk-time" aria-hidden="true" />
          <span className="tk-bar" aria-hidden="true" />
        </a>
      )}
      <h3 className="tk-name">
        {t.url ? (
          <a href={t.url} {...out}>
            <b>{t.title}</b>
          </a>
        ) : (
          <b>{t.title}</b>
        )}
      </h3>
      {/* the record: three lines, each on the same rule across all three picks */}
      <p className="tk-fact">{t.event}</p>
      <p className="tk-fact">{t.place}</p>
      <p className="tk-fact tk-when">
        <span>{month(t.date)}</span>
        {t.mins && <span>{t.mins} min</span>}
      </p>
      <p className="tk-note">{t.note}</p>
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
    </article>
  )
}

function Row({ t, id }: { t: Talk; id: string }) {
  const cells = (
    <>
      <span className="tk-date">{day(t.date)}</span>
      <span className="tk-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.thumb && <img src={t.thumb} alt="" width={96} height={54} loading="lazy" />}
      </span>
      <span className="tk-title">
        <b>{t.title}</b>
        <span className="tk-event">{[t.event, t.place].filter(Boolean).join(", ")}</span>
      </span>
      <span className="tk-kind">{t.kind}</span>
    </>
  )
  return t.url ? (
    <a className="tk-row" id={id} href={t.url} {...out}>
      {cells}
    </a>
  ) : (
    <div className="tk-row" id={id}>
      {cells}
    </div>
  )
}

export default function Talks() {
  const all = (talks as Talk[]).map((t, i) => ({ t, id: `t${i}` }))
  const picks = all.filter((x) => x.t.pick).sort((a, b) => (a.t.pick || 0) - (b.t.pick || 0))
  const years: { year: string; rows: typeof all }[] = []
  for (const x of all) {
    if (x.t.pick) continue
    const year = (x.t.date || "").slice(0, 4) || "undated"
    const last = years[years.length - 1]
    if (last && last.year === year) last.rows.push(x)
    else years.push({ year, rows: [x] })
  }

  // the strip of months: one column a month from the first year to the last, one square a talk
  const dated = all.filter((x) => (x.t.date || "").length >= 7)
  const ys = dated.map((x) => Number((x.t.date as string).slice(0, 4)))
  const y0 = Math.min(...ys)
  const y1 = Math.max(...ys)
  const months = Array.from({ length: (y1 - y0 + 1) * 12 }, (_, m) => {
    const key = `${y0 + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`
    return dated.filter((x) => (x.t.date as string).startsWith(key)).sort((a, b) => ((a.t.date as string) < (b.t.date as string) ? -1 : 1))
  })
  const span = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i)
  // a talk someone else gave in his place ("proxy") is listed but not counted
  const rest = `${all.filter((x) => !x.t.proxy).length} talks, ${y0} to ${y1}`

  return (
    <div className={`talks ${plexMono.className}`}>
      <div className="tk-wrap">
        <header className="tk-top">
          <p className="tk-crumb">
            <Link href="/">dmarz/</Link>talks
          </p>
          <p className="tk-readout" data-rest={rest}>
            {rest}
          </p>
          <div className="tk-span" aria-hidden="true">
            {months.map((cells, m) => (
              <span className="tk-mo" key={m}>
                {cells.map(({ t, id }) => (
                  <i
                    key={id}
                    className={t.pick ? "is-pick" : t.url ? undefined : "is-off"}
                    data-for={id}
                    data-label={`${day(t.date)} ${(t.date as string).slice(0, 4)}  ${t.title}`}
                  />
                ))}
              </span>
            ))}
          </div>
          <div className="tk-axis" aria-hidden="true">
            {span.map((y) => (
              <span key={y}>{y}</span>
            ))}
          </div>
        </header>
        <main className="tk-list">
          {picks.length > 0 && (
            <section className="tk-picks">
              <h2 className="tk-head">highlights</h2>
              <div className="tk-trio">
                {picks.map(({ t, id }) => (
                  <Pick key={id} t={t} id={id} />
                ))}
              </div>
            </section>
          )}
          <section className="tk-rest">
            <h2 className="tk-head">archive</h2>
            <p className="tk-aside">Talks range from last-minute hacker house talks and salons to prepared talks at academic institutions.</p>
            {years.map((y) => (
              <section className="tk-yr" key={y.year}>
                <h3 className="tk-year">{y.year}</h3>
                <div className="tk-rows">
                  {y.rows.map(({ t, id }) => (
                    <Row key={id} t={t} id={id} />
                  ))}
                </div>
              </section>
            ))}
          </section>
        </main>
      </div>
      <TalksLive />
    </div>
  )
}
