#!/usr/bin/env node
// Adds one event to src/lib/events.json, the list behind /events.
//
//   node scripts/add-event.mjs https://luma.com/abc123            reads title, day, time and city from the page
//   node scripts/add-event.mjs https://luma.com/abc123 --host     an event I host (found by itself when the page lists dmarz as a host)
//   node scripts/add-event.mjs --title "Salon" --date 2027-02-12 --place "The School, Brooklyn, NY" --host
//
// More flags: --going, --kind salon, --with "Flashbots, Hack VC", --time 18:30, --end 2027-02-14, --url URL, --dry.
// Any flag wins over what the page says. Adding a link that is already in the list refreshes its day and time
// and keeps the words set by hand.
// The page sorts past from upcoming by the day, so nothing needs moving afterwards. Commit and push to publish.

import { readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const FILE = fileURLToPath(new URL("../src/lib/events.json", import.meta.url))
const ME = /^dmarz$/i

function fail(msg) {
  console.error(`add-event: ${msg}`)
  process.exit(1)
}

const args = process.argv.slice(2)
const flags = {}
let link = null
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (!a.startsWith("--")) {
    if (link) fail(`two links given (${link} and ${a}); add one event at a time`)
    link = a
  } else if (["--host", "--going", "--dry"].includes(a)) flags[a.slice(2)] = true
  else if (["--title", "--date", "--end", "--time", "--place", "--kind", "--with", "--url"].includes(a)) {
    if (args[i + 1] === undefined) fail(`${a} needs a value`)
    flags[a.slice(2)] = args[++i]
  } else fail(`unknown flag ${a}; see the top of scripts/add-event.mjs`)
}
if (flags.host && flags.going) fail("pick one of --host and --going")
link = link || flags.url || null

// The first schema.org Event on the page (Luma, Eventbrite and Partiful all publish one).
function eventOn(html) {
  const blocks = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/g)
  for (const b of blocks) {
    let data
    try {
      data = JSON.parse(b[1])
    } catch {
      continue
    }
    const list = Array.isArray(data) ? data : data["@graph"] || [data]
    const hit = list.find((x) => x && /Event$/.test(String(x["@type"])))
    if (hit) return hit
  }
  return null
}

// The city the page gives. Luma hides the street until you register; the city is all the list shows anyway.
function placeOf(loc) {
  if (!loc) return null
  if (/Virtual/.test(String(loc["@type"]))) return "online"
  if (typeof loc.name === "string" && /^[^,]+, [A-Z]{2}$/.test(loc.name)) return loc.name
  const a = loc.address
  if (a && typeof a === "object" && a.addressLocality) return [a.addressLocality, a.addressRegion].filter(Boolean).join(", ")
  return typeof loc.name === "string" ? loc.name : null
}

// Luma leaves the schema.org block off events that are not listed publicly; the page still carries the event in its
// own data, with times in UTC and the event's time zone beside them.
function lumaOn(html) {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!m) return null
  let data
  try {
    data = JSON.parse(m[1]).props.pageProps.initialData.data
  } catch {
    return null
  }
  const ev = data && data.event
  if (!ev || !ev.name || !ev.start_at) return null
  const local = (iso) => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: ev.timezone || "UTC", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso))
    const p = Object.fromEntries(parts.map((x) => [x.type, x.value]))
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
  }
  const geo = ev.geo_address_info || {}
  return {
    name: ev.name,
    startDate: local(ev.start_at),
    endDate: ev.end_at ? local(ev.end_at) : "",
    location: ev.location_type === "offline" || geo.city ? { name: geo.city_state || geo.city || null } : { "@type": "VirtualLocation" },
    organizer: (data.hosts || []).map((h) => ({ name: h.name })),
  }
}

// US state names as Luma spells them out ("Berkeley, California"), for the short form the list uses.
const STATES = { California: "CA", "New York": "NY", Colorado: "CO", Texas: "TX", Massachusetts: "MA", Washington: "WA", Florida: "FL", Illinois: "IL" }
function short(place) {
  if (!place) return place
  const [city, region] = place.split(", ")
  return region && STATES[region] ? `${city}, ${STATES[region]}` : place
}

const found = {}
if (link) {
  if (!/^https?:\/\//.test(link)) fail(`${link} is not a link; it should start with https://`)
  let ev = null
  try {
    const res = await fetch(link, { headers: { "user-agent": "Mozilla/5.0 (events list)" }, redirect: "follow" })
    if (res.ok) {
      const html = await res.text()
      ev = eventOn(html) || lumaOn(html)
    }
    else console.error(`add-event: ${link} answered ${res.status}; using the flags only`)
  } catch (e) {
    console.error(`add-event: could not reach ${link} (${e.message}); using the flags only`)
  }
  if (ev) {
    found.title = ev.name
    // startDate carries the event's own clock ("2026-07-31T11:00:00.000-07:00"), so the day and time are read as written.
    const start = String(ev.startDate || "")
    if (/^\d{4}-\d{2}-\d{2}/.test(start)) found.date = start.slice(0, 10)
    if (/T\d{2}:\d{2}/.test(start)) found.time = start.slice(11, 16)
    const end = String(ev.endDate || "")
    if (/^\d{4}-\d{2}-\d{2}/.test(end) && end.slice(0, 10) !== found.date) found.end = end.slice(0, 10)
    found.place = short(placeOf(Array.isArray(ev.location) ? ev.location[0] : ev.location))
    const hosts = [].concat(ev.organizer || []).map((o) => o && o.name)
    if (hosts.some((n) => ME.test(String(n || "").trim()))) found.host = true
  }
}

const row = {
  title: flags.title || found.title,
  kind: flags.kind || null,
  date: flags.date || found.date,
  end: flags.end || found.end || null,
  time: flags.time || found.time || null,
  place: flags.place || found.place || null,
  role: flags.host ? "host" : flags.going ? "going" : found.host ? "host" : "going",
  with: flags.with || null,
  url: flags.url || link,
}
if (!row.title) fail("no title: the page gave none, so pass --title")
if (!row.date) fail("no day: the page gave none, so pass --date YYYY-MM-DD (or YYYY-MM when only the month is set)")
if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(row.date)) fail(`--date ${row.date} should look like 2027-02-12 or 2027-02`)
if (row.end && !/^\d{4}-\d{2}-\d{2}$/.test(row.end)) fail(`--end ${row.end} should look like 2027-02-14`)
if (row.time && !/^\d{2}:\d{2}$/.test(row.time)) fail(`--time ${row.time} should look like 18:30`)

const list = JSON.parse(readFileSync(FILE, "utf8"))
const at = row.url ? list.findIndex((e) => e.url === row.url) : -1
if (at >= 0) {
  // Adding a link again refreshes its day and time from the page; words set by hand stay unless a flag changes them.
  const old = list[at]
  if (!flags.title) row.title = old.title
  if (!flags.place) row.place = old.place || row.place
  if (!flags.kind) row.kind = old.kind
  if (!flags.with) row.with = old.with
  if (!flags.host && !flags.going) row.role = old.role
  list.splice(at, 1)
}
list.push(row)
list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

console.log(`${at >= 0 ? "replaced" : "added"}: ${row.date}${row.time ? " " + row.time : ""}  ${row.title}  (${row.role})  ${row.place || "no place"}`)
if (flags.dry) console.log("dry run: nothing written")
else {
  writeFileSync(FILE, JSON.stringify(list, null, 2) + "\n")
  console.log("written to src/lib/events.json; commit and push to publish")
}
