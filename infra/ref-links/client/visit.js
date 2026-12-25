// Runs on every page that is counted. Sends one view, the seconds the page was on screen, and clicks on links, buttons
// and pictures. No cookies, nothing kept in the browser, and nothing that is typed.
;(() => {
  const script = document.currentScript
  const door = new URL("e", script.src).href
  let view, page, shown, since, pressed

  const send = (body) => navigator.sendBeacon(door, JSON.stringify({ id: view, ...body }))

  const pause = () => {
    if (since) shown += performance.now() - since
    since = 0
    send({ kind: "time", seconds: Math.round(shown / 1000) })
  }

  const open = (referer, url = location.href) => {
    view = [...crypto.getRandomValues(new Uint8Array(12))].map((byte) => byte.toString(16).padStart(2, "0")).join("")
    page = location.pathname
    shown = pressed = 0
    since = document.visibilityState === "visible" ? performance.now() : 0
    send({ kind: "view", url, title: document.title, referer })
    const clean = new URL(location.href)
    if (clean.searchParams.has("ref")) {
      clean.searchParams.delete("ref")
      history.replaceState(history.state, "", clean)
    }
  }

  // A move inside a page that swaps its content without loading, as the home page does.
  const moved = () => {
    if (location.pathname === page) return
    pause()
    setTimeout(() => open(location.origin), 50)
    page = location.pathname
  }
  const push = history.pushState
  history.pushState = function (...args) {
    push.apply(this, args)
    moved()
  }
  addEventListener("popstate", moved)

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") pause()
    else since = performance.now()
  })
  addEventListener("pagehide", () => since && pause())
  addEventListener("pageshow", (event) => event.persisted && open(location.origin))

  const onPress = (event) => {
    const on = event.target instanceof Element && event.target.closest("a, button, summary, [role=button], [role=tab], img")
    if (!on || pressed++ >= 100) return
    const picture = on.matches("img") ? on : on.querySelector("img")
    const words = on.getAttribute("aria-label") || on.innerText || on.title || picture?.alt || on.id || ""
    const link = on.closest("a")?.href || picture?.currentSrc || ""
    send({ kind: "click", label: words.replace(/\s+/g, " ").trim().slice(0, 100), href: link.startsWith("http") ? link : "" })
  }
  addEventListener("click", onPress, true)
  addEventListener("auxclick", (event) => event.button === 1 && onPress(event), true)

  // The address the page was opened with: a page may tidy its own address bar before this runs, as orbits does.
  open(document.referrer, performance.getEntriesByType("navigation")[0]?.name || location.href)
})()
