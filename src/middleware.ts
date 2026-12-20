import { createMiddlewareClient } from "@supabase/auth-helpers-nextjs"
import { NextResponse } from "next/server"

import type { NextFetchEvent, NextRequest } from "next/server"

// Tells infra/ref-links where a visitor came from. It decides what to store; the page never waits for it.
function reportArrival(req: NextRequest, event: NextFetchEvent) {
  const { hostname, pathname, search, searchParams } = req.nextUrl
  const referer = req.headers.get("referer") ?? ""
  const dest = req.headers.get("sec-fetch-dest")
  const opensPage = dest ? dest === "document" : /text\/html/.test(req.headers.get("accept") ?? "")
  const prefetch = /prefetch|prerender/.test(req.headers.get("sec-purpose") ?? req.headers.get("purpose") ?? "")
  if (req.method !== "GET" || !opensPage || prefetch) return
  if (!referer && !searchParams.has("ref") && !searchParams.has("utm_source")) return
  event.waitUntil(
    fetch("https://go.dmarz.xyz/hit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        page: (hostname + pathname).replace(/\/$/, ""),
        search,
        referer,
        country: req.headers.get("x-vercel-ip-country") ?? "",
        ua: req.headers.get("user-agent") ?? "",
      }),
    }).catch((error) => console.error("arrival not reported", error)),
  )
}

export async function middleware(req: NextRequest, event: NextFetchEvent) {
  if (req.nextUrl.pathname !== "/slot") {
    reportArrival(req, event)
    return NextResponse.next()
  }
  const res = NextResponse.next()

  //   const cookieStore = cookies()
  //   const jwt = cookieStore.get("jwt")
  //   console.log({ jwt })
  console.log("middleware", req.headers)
  const supabase = createMiddlewareClient({ req, res })
  const session = await supabase.auth.getSession()
  console.log("refreshing session", { session })
  return res
}

export const config = {
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
}
