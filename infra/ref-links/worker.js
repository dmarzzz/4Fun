// Visitors of dmarz.xyz and its subdomains: page views, time on page, clicks, and where people come from.
//   writing:  client/visit.js runs on the pages and posts to /_v/e on its own host. This Worker sits in front of the sites in
//             SITES and adds the script to their pages; the home page (on Vercel) loads it in src/app/layout.tsx.
//   links:    dmarz.xyz/x is for the X bio, dmarz.xyz/ig for Instagram; any page also takes ?ref=NAME. The script counts the
//             visit and takes the ref out of the address bar. The home page's /x and /ig come in by next.config.js.
//   reading:  Monitor > Visitors in cyber (cyber.dmarz.xyz), behind its sign-in.
// Not counted: bots, and browsers that have opened that page (it sets the cookie me=1).
// Only dmarz.xyz and the pages it leads to are counted: about, talks, hi, visual, writings, projects, orbits, and the notes writings links to.
// orbits.dmarz.xyz is a server of its own behind Cloudflare's proxy; orbits.host, the shared address, is not counted.
// New bio link: add it to REFS, to next.config.js and to the hi routes. New site: add it to SITES and to routes.
import { stats } from "./stats.js"

const REFS = ["x", "ig"]
const HOME = "www.dmarz.xyz"

// to: where a bio link lands. scripts: false for pages that forbid scripts; their views are counted here, without time or clicks.
const SITES = {
  "go.dmarz.xyz": { to: `https://${HOME}/` },
  "writings.dmarz.xyz": {},
  "visual.dmarz.xyz": {},
  "projects.dmarz.xyz": {},
  "talks.dmarz.xyz": { to: `https://${HOME}/talks`, moved: true },
  "hi.dmarz.xyz": { to: "https://hi.dmarz.xyz/contact" },
  "orbits.dmarz.xyz": {},
  "notes.dmarz.xyz": { scripts: false },
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|curl|wget|python|go-http|node-fetch|axios|scrapy/i

const cut = (text, most) => (typeof text === "string" && text ? text.slice(0, most) : null)
const own = (host) => host === "dmarz.xyz" || host.endsWith(".dmarz.xyz")
const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 24)
const parsed = (address) => {
  try {
    return new URL(address)
  } catch {
    return null
  }
}

const skipped = (headers) => BOT.test(headers.get("User-Agent") ?? "bot") || /(^|;\s*)me=1(;|$)/.test(headers.get("Cookie") ?? "")

async function visitorOf(request, env) {
  const { headers } = request
  const words = [env.SALT, new Date().toISOString().slice(0, 10), headers.get("CF-Connecting-IP"), headers.get("User-Agent")].join("|")
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(words))
  return [...new Uint8Array(hash)].slice(0, 10).map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

function source(params, referer) {
  const from = (parsed(referer)?.hostname ?? "").toLowerCase().replace(/^www\./, "")
  if (own(from)) return { ref: null, via: "own" }
  const tag = (params.get("ref") || params.get("utm_source") || "").trim().toLowerCase()
  if (tag) return { ref: cut(tag, 100), via: "tag" }
  return from ? { ref: cut(from, 100), via: "referer" } : { ref: null, via: "direct" }
}

async function keepView(request, env, { id, url, title, referer, country }) {
  const { ref, via } = source(url.searchParams, referer)
  const visitor = await visitorOf(request, env)
  const ua = request.headers.get("User-Agent")
  // The count stops one sender from filling the table.
  await env.DB.prepare(
    `INSERT OR IGNORE INTO views (id, at, visitor, site, page, title, ref, via, referer, country, phone, ua)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM views WHERE visitor = ?) < 300`,
  )
    .bind(
      id, new Date().toISOString(), visitor, url.hostname, cut((url.hostname + url.pathname).replace(/\/$/, ""), 300), cut(title, 200),
      ref, via, via === "own" ? null : cut(referer, 500), country ?? request.cf?.country ?? null, /Mobi|Android|iPhone/.test(ua) ? 1 : 0, cut(ua, 500), visitor,
    )
    .run()
}

async function take(request, env) {
  const done = new Response(null, { status: 204 })
  const from = parsed(request.headers.get("Origin"))
  if (!from || !own(from.hostname)) return done
  const text = await request.text()
  if (text.length > 8000) return done
  let sent
  try {
    sent = JSON.parse(text)
  } catch {
    return done
  }
  if (!/^[0-9a-f]{24}$/.test(sent?.id)) return done
  // Time and clicks only count for a view that was stored, so bots are turned away once, here.
  if (sent.kind === "view") {
    if (skipped(request.headers)) return done
    const url = parsed(sent.url)
    if (url && url.hostname === from.hostname) await keepView(request, env, { ...sent, url })
  } else if (sent.kind === "time" && Number.isFinite(sent.seconds)) {
    const seconds = Math.min(Math.max(Math.round(sent.seconds), 0), 4 * 3600)
    await env.DB.prepare("UPDATE views SET seconds = MAX(COALESCE(seconds, 0), ?) WHERE id = ?").bind(seconds, sent.id).run()
  } else if (sent.kind === "click") {
    const label = cut(sent.label, 100) ?? cut(sent.href, 100)
    if (label) {
      await env.DB.prepare(
        `INSERT INTO presses (at, view, label, href) SELECT ?, id, ?, ? FROM views
         WHERE id = ? AND (SELECT COUNT(*) FROM presses WHERE view = ?) < 100`,
      )
        .bind(new Date().toISOString(), label, cut(sent.href, 500), sent.id, sent.id)
        .run()
    }
  }
  return done
}

// The home page's middleware of PR #16 posts its arrivals here. Goes away once the home page loads client/visit.js.
async function hit(request, env) {
  const sent = await request.json().catch(() => null)
  const url = parsed(`https://${sent?.page}${sent?.search ?? ""}`)
  if (url?.hostname === HOME && typeof sent.ua === "string" && !BOT.test(sent.ua)) {
    const visitor = new Request(request.url, { headers: { "User-Agent": sent.ua } })
    await keepView(visitor, env, { id: newId(), url, referer: sent.referer, country: cut(sent.country, 2) })
  }
  return new Response(null, { status: 204 })
}

const opensPage = ({ method, headers }) =>
  method === "GET" &&
  !/prefetch|prerender/.test(headers.get("Sec-Purpose") ?? headers.get("Purpose") ?? "") &&
  (headers.has("Sec-Fetch-Dest") ? headers.get("Sec-Fetch-Dest") === "document" : /text\/html/.test(headers.get("Accept") ?? ""))

async function page(request, env, ctx, site) {
  // Always ask for the whole page: a "not modified" answer would leave an old copy without the script.
  const whole = new Request(request, { redirect: "manual" })
  whole.headers.delete("If-None-Match")
  whole.headers.delete("If-Modified-Since")
  const response = await fetch(whole)
  if (response.status !== 200 || !/text\/html/.test(response.headers.get("Content-Type") ?? "")) return response

  if (site.scripts === false) {
    if (!skipped(request.headers)) {
      const copy = response.clone()
      const keep = async () => {
        const title = /<title>([^<]*)/i.exec(await copy.text())?.[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&#34;|&quot;/g, '"')
        await keepView(request, env, { id: newId(), url: new URL(request.url), title, referer: request.headers.get("Referer") })
      }
      ctx.waitUntil(keep().catch((error) => console.error("view not stored", error.message)))
    }
    return response
  }

  const out = new Response(response.body, response)
  out.headers.delete("ETag")
  const policy = out.headers.get("Content-Security-Policy")
  if (policy) {
    out.headers.set("Content-Security-Policy", policy.replace(/script-src (?![^;]*'self')/, "script-src 'self' "))
  }
  const tag = '<script defer src="/_v/visit.js"></script>'
  return new HTMLRewriter().on("head", { element: (head) => void head.append(tag, { html: true }) }).transform(out)
}

export default {
  async fetch(request, env, ctx) {
    ctx.passThroughOnException()
    const url = new URL(request.url)
    const { hostname, pathname, search } = url
    const site = SITES[hostname]
    if (!site) return fetch(request)

    if (pathname === "/_v/e" && request.method === "POST") {
      return take(request, env).catch((error) => {
        console.error("not stored", error.message)
        return new Response(null, { status: 204 })
      })
    }
    if (pathname === "/_v/visit.js") {
      const script = await env.ASSETS.fetch(new URL("/visit.js", url))
      return new Response(script.body, {
        headers: {
          "Content-Type": "text/javascript; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
          "Cross-Origin-Resource-Policy": "cross-origin",
          "X-Content-Type-Options": "nosniff",
        },
      })
    }

    const ref = pathname.toLowerCase().replace(/^\/|\/$/g, "")
    if (REFS.includes(ref)) {
      return new Response(null, {
        status: 302,
        headers: { Location: `${site.to ?? `https://${hostname}/`}?ref=${ref}`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
      })
    }
    if (hostname === "go.dmarz.xyz") {
      if (pathname === "/hit" && request.method === "POST") return hit(request, env)
      return pathname.startsWith("/stats") ? stats(request, env) : Response.redirect(site.to, 302)
    }
    if (site.moved) return Response.redirect(site.to + search, 302)
    return opensPage(request) ? page(request, env, ctx, site) : fetch(request)
  },
}
