// go.dmarz.xyz/stats: the page (client/stats.html) and the numbers behind it (/stats/data). Opened once with ?key=, which
// becomes a cookie; the Worker holds only the key's SHA-256. Without it the address is a plain 404.
const WHOLE = { days: 30, most: 366 }

const private_ = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" }

async function allowed(key, env) {
  if (!key || !env.STATS_KEY_SHA256) return false
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key))
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("") === env.STATS_KEY_SHA256
}

async function data(url, env) {
  const days = Math.min(Math.max(parseInt(url.searchParams.get("days")) || WHOLE.days, 1), WHOLE.most)
  const shift = Math.min(Math.max(parseInt(url.searchParams.get("shift")) || 0, -840), 840)
  const day = `date(v.at, '${shift} minutes')`
  const today = new Date(Date.now() + shift * 60000)
  const first = new Date(today.getTime() - (days - 1) * 86400000).toISOString().slice(0, 10)
  const since = new Date(Date.parse(first) - shift * 60000).toISOString()

  const where = ["v.at >= ?"]
  const values = [since]
  for (const name of ["site", "page", "ref"]) {
    const value = url.searchParams.get(name)
    if (!value) continue
    if (name === "ref") {
      // Everything the people from this source did that day, not only the page they landed on.
      where.push("v.visitor IN (SELECT visitor FROM views WHERE " + (value === "direct" ? "via = 'direct'" : "ref = ?") + ")")
      if (value !== "direct") values.push(value)
    } else {
      where.push(`v.${name} = ?`)
      values.push(value)
    }
  }
  const from = `FROM views v WHERE ${where.join(" AND ")}`
  const ask = (sql, ...more) => env.DB.prepare(sql).bind(...values, ...more)

  const [total, middle, clicks, live, people, daily, pages, sources, pressed, countries] = await env.DB.batch([
    ask(`SELECT COUNT(*) views, COUNT(DISTINCT v.visitor) visitors, SUM(v.phone) phone ${from}`),
    ask(`SELECT seconds FROM (SELECT v.seconds, ROW_NUMBER() OVER (ORDER BY v.seconds) n, COUNT(*) OVER () c ${from} AND v.seconds IS NOT NULL) WHERE n = (c + 1) / 2`),
    ask(`SELECT COUNT(*) n FROM presses p JOIN views v ON v.id = p.view WHERE ${where.join(" AND ")}`),
    env.DB.prepare("SELECT COUNT(DISTINCT visitor) n FROM views WHERE at >= ?").bind(new Date(Date.now() - 5 * 60000).toISOString()),
    ask(`SELECT ${day} day, COUNT(DISTINCT v.visitor) visitors ${from} GROUP BY 1`),
    ask(`SELECT ${day} day, v.site, COUNT(*) views, COUNT(DISTINCT v.visitor) visitors ${from} GROUP BY 1, 2`),
    ask(`SELECT page, MAX(title) title, COUNT(*) views, COUNT(DISTINCT visitor) visitors, MAX(CASE WHEN n = (timed + 1) / 2 THEN seconds END) seconds FROM (
           SELECT v.page, v.title, v.visitor, v.seconds, COUNT(v.seconds) OVER (PARTITION BY v.page) timed,
             ROW_NUMBER() OVER (PARTITION BY v.page ORDER BY v.seconds IS NULL, v.seconds) n ${from}
         ) GROUP BY page ORDER BY views DESC LIMIT 50`),
    ask(`SELECT COALESCE(v.ref, 'direct') ref, COUNT(DISTINCT v.visitor) visitors ${from} AND v.via != 'own' GROUP BY 1 ORDER BY 2 DESC LIMIT 50`),
    ask(`SELECT p.label, p.href, v.site, COUNT(*) n FROM presses p JOIN views v ON v.id = p.view WHERE ${where.join(" AND ")} GROUP BY 1, 2, 3 ORDER BY 4 DESC LIMIT 50`),
    ask(`SELECT COALESCE(v.country, '?') country, COUNT(DISTINCT v.visitor) visitors ${from} GROUP BY 1 ORDER BY 2 DESC LIMIT 50`),
  ])
  const list = Array.from({ length: days }, (_, n) => new Date(Date.parse(first) + n * 86400000).toISOString().slice(0, 10))
  return {
    days: list,
    total: { ...total.results[0], seconds: middle.results[0]?.seconds ?? null, clicks: clicks.results[0].n, live: live.results[0].n },
    people: people.results,
    daily: daily.results,
    pages: pages.results,
    sources: sources.results,
    clicks: pressed.results,
    countries: countries.results,
  }
}

export async function stats(request, env) {
  const url = new URL(request.url)
  const given = url.searchParams.get("key")
  if (url.pathname === "/stats" && (await allowed(given, env))) {
    const headers = new Headers({ ...private_, Location: "/stats" })
    headers.append("Set-Cookie", `stats=${given}; Path=/stats; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax`)
    headers.append("Set-Cookie", "me=1; Domain=dmarz.xyz; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax")
    return new Response(null, { status: 302, headers })
  }
  const held = /(?:^|;\s*)stats=([^;]+)/.exec(request.headers.get("Cookie") ?? "")?.[1]
  if (!(await allowed(held, env))) return new Response("Not found", { status: 404, headers: private_ })
  if (url.pathname === "/stats/data") return Response.json(await data(url, env), { headers: private_ })
  if (url.pathname !== "/stats") return new Response("Not found", { status: 404, headers: private_ })
  const html = await env.ASSETS.fetch(new URL("/stats.html", url))
  return new Response(html.body, {
    headers: {
      ...private_,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    },
  })
}
