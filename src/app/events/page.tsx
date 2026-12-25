import Link from "next/link"
import { plexMono } from "../../lib/fonts"
import events from "../../lib/events.json"
import "./events.css"

// The events page, from src/lib/events.json (title, kind, date, end, time, place, role, with, url).
// "role" is "host" for an event I host and "going" for one I only attend. "date" is YYYY-MM-DD, or YYYY-MM
// while only the month is set. An event is upcoming until its last day has passed in New York; the page is
// rebuilt at most once an hour, so events move from upcoming to past without a deploy.
// Add one with `node scripts/add-event.mjs <link>`.

export const metadata = {
  title: "dmarz/events",
  description: "events I host and events I go to",
}

export const revalidate = 3600

type Ev = {
  title: string
  kind: string | null
  date: string
  end: string | null
  time: string | null
  place: string | null
  role: string
  with: string | null
  url: string | null
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
}

// The last day an event is still on: its end day, or the end of the month or year when that is all that is set.
function last(e: Ev) {
  const d = e.end || e.date
  return d.length >= 10 ? d : d.length === 7 ? `${d}-31` : `${d}-12-31`
}

function monthDay(d: string) {
  return `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}`
}

// A past row's day: "Nov 7", "Jun 11-14", or the month alone.
function day(e: Ev) {
  const d = e.date
  if (d.length < 7) return ""
  if (d.length < 10) return MONTHS[Number(d.slice(5, 7)) - 1]
  if (!e.end) return monthDay(d)
  return e.end.slice(0, 7) === d.slice(0, 7) ? `${monthDay(d)}-${Number(e.end.slice(8, 10))}` : `${monthDay(d)} - ${monthDay(e.end)}`
}

function clock(t: string) {
  const h = Number(t.slice(0, 2))
  return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`
}

// An upcoming event's day in full: "Sat, Jan 16, 2027, 6:30 PM", or "January 2027" while only the month is set.
function when(e: Ev) {
  const d = e.date
  if (d.length < 7) return d
  if (d.length < 10) return `${LONG[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`
  const week = DAYS[new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)))).getUTCDay()]
  const parts = [`${week}, ${day(e)}`, d.slice(0, 4)]
  if (e.time) parts.push(clock(e.time))
  return parts.join(", ")
}

function facts(e: Ev) {
  return [e.kind, e.with ? `with ${e.with}` : null, e.place].filter(Boolean).join(" / ")
}

function Role({ e, past }: { e: Ev; past: boolean }) {
  if (e.role === "host") return <span className="ev-role ev-host">{past ? "hosted" : "hosting"}</span>
  return <span className="ev-role">{past ? "went" : "going"}</span>
}

const out = { target: "_blank", rel: "noopener noreferrer" }

function Next({ e, first }: { e: Ev; first: boolean }) {
  const cells = (
    <>
      <span className={first ? "ev-when ev-soon" : "ev-when"}>{when(e)}</span>
      <span className="ev-title">
        <b>{e.title}</b>
      </span>
      <Role e={e} past={false} />
      <span className="ev-facts">{facts(e)}</span>
    </>
  )
  const cls = `ev-next ev-${e.role}`
  return e.url ? (
    <a className={cls} href={e.url} {...out}>
      {cells}
    </a>
  ) : (
    <div className={cls}>{cells}</div>
  )
}

function Row({ e }: { e: Ev }) {
  const cells = (
    <>
      <span className="ev-date">{day(e)}</span>
      <span className="ev-title">
        <b>{e.title}</b>
        <span className="ev-facts">{facts(e)}</span>
      </span>
      <Role e={e} past />
    </>
  )
  const cls = `ev-row ev-${e.role}`
  return e.url ? (
    <a className={cls} href={e.url} {...out}>
      {cells}
    </a>
  ) : (
    <div className={cls}>{cells}</div>
  )
}

export default function Events() {
  const now = today()
  const all = events as Ev[]
  const key = (e: Ev) => `${e.date}-${e.title}`
  const next = all.filter((e) => last(e) >= now).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  const past = all.filter((e) => last(e) < now).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
  const years: { year: string; rows: Ev[] }[] = []
  for (const e of past) {
    const year = e.date.slice(0, 4)
    const group = years[years.length - 1]
    if (group && group.year === year) group.rows.push(e)
    else years.push({ year, rows: [e] })
  }
  return (
    <div className={`events ${plexMono.className}`}>
      <p className="ev-crumb">
        <Link href="/">dmarz/</Link>events
      </p>
      <main className="ev-list">
        <section className="ev-upcoming">
          <h2 className="ev-head">upcoming</h2>
          {next.length > 0 ? next.map((e, i) => <Next key={key(e)} e={e} first={i === 0} />) : <p className="ev-none">nothing posted yet</p>}
        </section>
        <section className="ev-past">
          <h2 className="ev-head">past</h2>
          {years.map((y) => (
            <section key={y.year}>
              <h3 className="ev-year">{y.year}</h3>
              {y.rows.map((e) => (
                <Row key={key(e)} e={e} />
              ))}
            </section>
          ))}
        </section>
      </main>
    </div>
  )
}
