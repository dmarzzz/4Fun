// Where visitors come from, for dmarz.xyz and the sites in SITES. One row per arrival in the D1 database "refs":
//   via "link":    a bio link. dmarz.xyz/x is for X, dmarz.xyz/ig for Instagram; the visitor lands on the clean address.
//   via "tag":     ?ref=NAME or ?utm_source=NAME on any page (ChatGPT adds utm_source=chatgpt.com by itself).
//   via "referer": no tag, but the browser named the outside site it came from; ref is that site's host.
// Arrivals with none of these, and moves between his own pages, are not stored.
// The home page is on Vercel: next.config.js sends its /x and /ig here through go.dmarz.xyz, and src/middleware.ts
// posts its other arrivals to go.dmarz.xyz/hit.
// New bio link: add it to REFS, to next.config.js and to the hi routes. New site: add it to SITES and to routes.
const REFS = ["x", "ig"]

const SITES = {
  "go.dmarz.xyz": "https://www.dmarz.xyz/",
  "writings.dmarz.xyz": "https://writings.dmarz.xyz/",
  "visual.dmarz.xyz": "https://visual.dmarz.xyz/",
  "talks.dmarz.xyz": "https://www.dmarz.xyz/talks",
  "hi.dmarz.xyz": "https://hi.dmarz.xyz/contact",
  "aso.dmarz.xyz": "https://aso.dmarz.xyz/",
}

const cut = (text, most) => (text ? text.slice(0, most) : null)

const own = (host) => host === "dmarz.xyz" || host.endsWith(".dmarz.xyz")

const hostOf = (address) => {
  try {
    return new URL(address).hostname.toLowerCase().replace(/^www\./, "")
  } catch {
    return ""
  }
}

// Says where an arrival came from, or null when it is not one to store.
function source(params, referer) {
  const from = hostOf(referer)
  if (own(from)) return null
  const tag = (params.get("ref") || params.get("utm_source") || "").trim().toLowerCase()
  if (tag) return { ref: tag, via: "tag" }
  return from ? { ref: from, via: "referer" } : null
}

async function keep(env, { ref, via, page, referer, country, ua }) {
  try {
    await env.DB.prepare("INSERT INTO clicks (at, ref, via, page, referer, country, ua) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(new Date().toISOString(), cut(ref, 100), via, cut(page, 300), cut(referer, 500), cut(country, 10), cut(ua, 500))
      .run()
  } catch (error) {
    console.error("arrival not stored", ref, page, error.message)
  }
}

// An arrival on the home page's site, posted by its middleware.
async function hit(request, env) {
  const sent = await request.json().catch(() => null)
  const text = (name) => (typeof sent?.[name] === "string" ? sent[name] : "")
  const from = source(new URLSearchParams(text("search")), text("referer"))
  if (from && text("page")) {
    await keep(env, { ...from, page: text("page"), referer: text("referer"), country: text("country"), ua: text("ua") })
  }
  return new Response(null, { status: 204 })
}

const prefetched = (headers) => /prefetch|prerender/.test(headers.get("Sec-Purpose") ?? headers.get("Purpose") ?? "")

const opensPage = ({ method, headers }) =>
  method === "GET" &&
  !prefetched(headers) &&
  (headers.has("Sec-Fetch-Dest") ? headers.get("Sec-Fetch-Dest") === "document" : /text\/html/.test(headers.get("Accept") ?? ""))

export default {
  async fetch(request, env, ctx) {
    ctx.passThroughOnException()
    const { hostname, pathname, searchParams } = new URL(request.url)
    const { method, headers } = request
    const to = SITES[hostname]
    const ref = pathname.toLowerCase().replace(/^\/|\/$/g, "")
    const seen = { referer: headers.get("Referer"), country: request.cf?.country, ua: headers.get("User-Agent") }

    if (to && REFS.includes(ref)) {
      const page = to.replace("https://", "").replace(/\/$/, "")
      if (method === "GET" && !prefetched(headers)) ctx.waitUntil(keep(env, { ref, via: "link", page, ...seen }))
      return new Response(null, {
        status: 302,
        // no-referrer: the landing page must not count the same person again by referer.
        headers: { Location: to, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" },
      })
    }
    if (hostname === "go.dmarz.xyz") {
      return pathname === "/hit" && method === "POST" ? hit(request, env) : Response.redirect(to, 302)
    }

    // Everything else is the site's own; a redirect (talks, for one) is passed on, not followed.
    const response = await fetch(request, { redirect: "manual" })
    const from = opensPage(request) && response.status < 400 ? source(searchParams, seen.referer) : null
    if (!from) return response
    ctx.waitUntil(keep(env, { ...from, page: (hostname + pathname).replace(/\/$/, ""), ...seen }))
    if (response.status < 300 || response.status === 304) return response
    const onward = new Response(response.body, response)
    onward.headers.set("Referrer-Policy", "no-referrer")
    return onward
  },
}
