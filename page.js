// The planners' page at work: the ten colours, the Start Again page to write on, the planner that runs in the page, the tabs and the sign-up.
// Nothing that is written here is sent or stored.
const $ = (s, r = document) => r.querySelector(s), all = (s, r = document) => [...r.querySelectorAll(s)]
const here = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.local|10\..*|192\.168\..*)$/.test(location.hostname)

for (const b of all("[data-set]")) {
  b.firstElementChild.style.background = b.dataset.hex
  b.addEventListener("click", () => {
    document.documentElement.dataset.color = b.dataset.set
    for (const x of all("[data-set]")) x.setAttribute("aria-pressed", `${x === b}`)
    $("[data-name]").textContent = b.getAttribute("aria-label")
  })
}

const sheet = $("[data-sheet]")
if (sheet) {
  $("[data-date]").value = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })
  sheet.addEventListener("submit", (e) => e.preventDefault())
  for (const b of all("[data-pick]")) b.addEventListener("click", () => {
    $("#one").value = b.textContent; $("[data-said]").textContent = `Written: ${b.textContent}. Now the first step.`
    $("#first").focus({ preventScroll: matchMedia("(min-width: 66rem)").matches })
  })
  $("[data-print]").addEventListener("click", () => print())
}

// The planner itself, running in the page. tools/demo.py drew its pages and wrote down where its links are, so a tap here does what it does on the tablet.
// One tap area for fingers and the mouse; for the keyboard the links are buttons: Tab goes in once, the arrows go from link to link.
for (const box of all("[data-live]")) {
  const img = $("img", box), links = $("[data-links]", box), where = $("[data-where]", box), back = $("[data-back]", box), say = $("[data-say]", box), root = new URL(`demo/${box.dataset.live}`, import.meta.url)
  let d, now, turn = 0
  const pic = (n) => `${root}/${n}.webp`
  const fill = () => {
    links.replaceChildren(...d.pages[now].map(([x, y, w, h, to, name], i) => { const b = document.createElement("button"); b.type = "button"; b.tabIndex = i ? -1 : 0; b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`; b.setAttribute("aria-label", to === d.last ? `${name}, in the whole planner` : name); b.dataset.to = to; return b }))
    if (now !== d.start || turn) return
    // One date is marked: today, while today is in the month the page has, by the visitor's own clock; otherwise the 14th.
    const t = new Date(), day = `${t.toLocaleDateString("en-US", { month: "long" })} ${t.getDate()}`, to = t.getFullYear() === 2027 ? d.names.findIndex((n) => n && /^\w+, /.test(n) && n.replace(/^\w+, /, "") === day) : -1, today = to > 0 && links.querySelector(`[data-to="${to}"]`)
    ;(today || links.querySelector('[aria-label*="January 14"]'))?.classList.add("hint")
    if (today) { say.textContent = "This is the planner itself. Tap today."; new Image().src = pic(to) }
  }
  const go = async (to, keys) => {
    if (to === now) return
    const mine = ++turn, next = new Image(); next.src = pic(to); await next.decode().catch(() => {}); if (mine !== turn) return
    now = to; img.src = next.src; img.alt = `The planner’s page: ${d.names[to] ?? "a page to write on"}`
    where.textContent = to === d.last ? "That page is in the whole planner" : d.names[to] ?? "A page to write on"; back.hidden = to === d.start; say.textContent = "This is the planner itself. Tap anything."
    fill(); if (keys) $("button", links)?.focus({ preventScroll: true })
  }
  const start = async () => {
    if (d) return; const r = await fetch(`${root}.json`); if (!r.ok || d) return; d = await r.json(); now = d.start; fill(); box.dataset.on = ""
    for (const n of new Set(d.pages[now].map((l) => l[4]))) if (/January 14|^Week 3/.test(d.names[n] ?? "")) new Image().src = pic(n)
  }
  links.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (b && !e.detail) return void go(Number(b.dataset.to), true)
    const r = links.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best, far = Math.max(14, r.width * 0.06)      // a tap beside a small number still counts
    for (const l of d?.pages[now] ?? []) { const dx = Math.max(l[0] / 100 * r.width - x, 0, x - (l[0] + l[2]) / 100 * r.width), dy = Math.max(l[1] / 100 * r.height - y, 0, y - (l[1] + l[3]) / 100 * r.height), f = Math.hypot(dx, dy); if (f < far) { far = f; best = l } }
    if (best) go(best[4])
  })
  links.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!step) return; e.preventDefault()
    const b = all("button", links), i = b.indexOf(document.activeElement), n = b[(i + step + b.length) % b.length]; b[i].tabIndex = -1; n.tabIndex = 0; n.focus({ preventScroll: true })
  })
  back.addEventListener("click", () => { go(d.start); $("button", links)?.focus({ preventScroll: true }) })
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); start() } }, { rootMargin: "300px" }).observe(box)
}

// What the date really is: before the year starts, say so.
{ const el = $("[data-season]"), days = Math.ceil((new Date(2027, 0, 1) - new Date()) / 864e5); if (el && days > 0 && days < 60) el.textContent = days === 1 ? "2027 starts tomorrow" : `2027 starts in ${days} days` }

// The free month: what is picked decides the file. Without this script the button gives the first of them.
for (const f of all("[data-take]")) {
  const file = $("[data-file]", f), next = $("[data-next]", f)
  const pick = () => { const v = new FormData(f), what = $('[name="what"]:checked', f); file.href = `../free/${what?.value ?? f.dataset.take}-2027-${v.get("tablet")}-${v.get("way")}-${v.get("start")}.pdf`; if (what) file.textContent = what.dataset.says }
  f.addEventListener("change", pick); f.addEventListener("submit", (e) => e.preventDefault()); pick()
  file.addEventListener("click", () => { if ($("#february") && /\/January/.test(file.href)) next.innerHTML = 'January is downloading. <a href="#february">February, too?</a>' })
}

const tabs = all(".rail a")
if (tabs.length) {
  const parts = tabs.map((a) => $(a.getAttribute("href")))
  const mark = () => { const y = innerHeight * 0.4; let k = 0; parts.forEach((p, i) => { if (p.getBoundingClientRect().top <= y) k = i }); if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) k = parts.length - 1; tabs.forEach((a, i) => i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")) }
  addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); mark()
}

// The email list. The box is empty until the visitor ticks it, and beehiiv's form (it sets cookies) is not loaded before.
// Its messages are the ones in beehiiv's own v3 loader, as in ~/boldsand-puzzles-lead/src/scripts/signup.ts.
const list = $("[data-list]")
if (list) {
  const yes = $("[data-yes]", list), warn = $("[data-warn]", list), test = $("[data-test]", list)
  yes.addEventListener("change", () => { if (yes.checked) warn.textContent = "" })
  $("[data-go]", list).addEventListener("click", () => {
    if (!yes.checked) { warn.textContent = "Tick the box first, so we know you want the emails."; yes.focus(); return }
    $("[data-step]", list).hidden = true
    if (here || !list.dataset.form) { test.hidden = false; $("input", test).focus() } else openForm($("[data-slot]", list), list.dataset.form, list.dataset.version).focus()
  })
  test.addEventListener("submit", (e) => { e.preventDefault(); location.href = test.action })
}
function openForm(slot, form, version) {
  const box = document.createElement("div"), f = document.createElement("iframe"), url = new URL(form), was = new URLSearchParams(location.search)
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) if (was.get(k)) url.searchParams.set(k, was.get(k).slice(0, 80))
  if (!url.searchParams.has("utm_source")) url.searchParams.set("utm_source", "site")
  if (!url.searchParams.has("utm_campaign")) url.searchParams.set("utm_campaign", "planners")
  url.searchParams.set("utm_term", `ticked-${version}`); url.searchParams.set("referrer", encodeURIComponent(location.href.split("#")[0]))
  const say = (m) => f.contentWindow.postMessage(m, url.origin), measure = () => { box.style.height = `${box.offsetHeight || 109}px`; f.style.height = "2000px" }
  const size = (h) => typeof h === "string" && /^\d+(\.\d+)?px$/.test(h) ? h : typeof h === "number" && h > 0 ? `${h}px` : null
  box.className = "signup-box"; box.style.height = "109px"; f.src = url.href; f.title = "Your email address"; f.className = "signup-frame"
  addEventListener("message", (e) => {
    if (e.source !== f.contentWindow || e.origin !== url.origin || !e.data || typeof e.data !== "object") return
    const t = e.data.type, h = size(e.data.payload?.height)
    if (t === "beehiiv:child-loaded") { measure(); requestAnimationFrame(() => say({ type: "beehiiv:parent-loaded", payload: { handlesRedirect: true } })) }
    else if ((t === "beehiiv:styles" || t === "beehiiv:challenge") && h) f.style.height = box.style.height = h
    else if (t === "beehiiv:challenge-resolved") { measure(); say({ type: "beehiiv:resize" }) }
    else if (t === "beehiiv:redirect" || t === "beehiiv:submitted" || t === "beehiiv:success-toast") location.href = new URL("one-more-click/", import.meta.url)
  })
  box.append(f); slot.append(box); return f
}
if (here) for (const p of all("[data-here]")) p.hidden = false
