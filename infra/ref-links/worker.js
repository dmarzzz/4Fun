// Ref links: dmarz.xyz/x is the link in the X bio, dmarz.xyz/ig the one on Instagram, and the same two endings work on
// every site in SITES. A click becomes one row in the D1 database "refs", then the visitor lands on the clean address.
// The home page is on Vercel, so next.config.js sends its /x and /ig here through go.dmarz.xyz.
// New ref: add it to REFS, to routes in wrangler.jsonc and to next.config.js. New site: add it to SITES and to routes.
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

async function keep(env, request, ref, to) {
  try {
    await env.DB.prepare("INSERT INTO clicks (at, ref, page, referer, country, ua) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(
        new Date().toISOString(),
        ref,
        to.replace("https://", "").replace(/\/$/, ""),
        cut(request.headers.get("Referer"), 500),
        request.cf?.country ?? null,
        cut(request.headers.get("User-Agent"), 500),
      )
      .run()
  } catch (error) {
    console.error("click not stored", ref, to, error.message)
  }
}

export default {
  async fetch(request, env, ctx) {
    const { hostname, pathname } = new URL(request.url)
    const to = SITES[hostname]
    const ref = pathname.toLowerCase().replace(/^\/|\/$/g, "")
    if (!to || !REFS.includes(ref)) {
      // Routes end in * so that /x?fbclid=... matches; any other path they catch belongs to the site itself.
      return hostname === "go.dmarz.xyz" ? Response.redirect(to, 302) : fetch(request)
    }
    const prefetch = /prefetch|prerender/.test(request.headers.get("Sec-Purpose") ?? request.headers.get("Purpose") ?? "")
    if (request.method === "GET" && !prefetch) ctx.waitUntil(keep(env, request, ref, to))
    return new Response(null, {
      status: 302,
      headers: { Location: to, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    })
  },
}
