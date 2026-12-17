/* Fémi & Ifẹọma Cat Café: shared settings for every page (and the admin page) */

/* ── Paste your Google Apps Script web app URL here (ends in /exec) ── */
const BOOKING_API = "https://script.google.com/macros/s/AKfycbznGIIicpsqq5L9G8vx0fz9DZ5N7tSYLvudn8L67hVV_i_OOpeiq9VgtPyLB2-evKrS/exec";
/* ──────────────────────────────────────────────────────────────────── */

const CAFE_WA = "2349119092562";

/* Visitor counter: once per visitor per day, no cookies, no personal data. Not on the admin page. */
(function () {
  if (!BOOKING_API || location.pathname.indexOf("/admin") === 0) return;
  try {
    const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Lagos" }));
    const day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const q = new URLSearchParams(location.search);
    if (q.has("booked")) return; // coming back from payment, already counted
    const seen = localStorage.getItem("fi-seen") === day;
    localStorage.setItem("fi-seen", day);
    const u = (q.get("utm_source") || "").toLowerCase(), r = (document.referrer || "").toLowerCase(), t = u + " " + r;
    const src = /instagram|\big\b/.test(t) ? "Instagram" : /google/.test(t) ? "Google" : /whatsapp|wa\.me/.test(t) ? "WhatsApp"
      : /tiktok/.test(t) ? "TikTok" : /facebook|\bfb\b/.test(t) ? "Facebook"
      : (!r && !u) || r.indexOf(location.hostname) >= 0 ? "Direct" : "Other";
    let first = localStorage.getItem("fi-first");
    if (!first) { first = day; localStorage.setItem("fi-first", day); }
    const w = Math.min(screen.width || innerWidth, screen.height || innerHeight);
    const dev = /iPad|Tablet/i.test(navigator.userAgent) || (w >= 600 && w < 1000 && "ontouchstart" in window) ? "tablet" : w < 600 ? "phone" : "desktop";
    let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    const qs = "&src=" + src + "&p=" + encodeURIComponent(location.pathname) + "&d=" + dev + "&tz=" + encodeURIComponent(tz)
      + "&lang=" + encodeURIComponent((navigator.language || "").slice(0, 5)) + "&r=" + (first !== day ? 1 : 0);
    fetch(BOOKING_API + "?action=hit&v=" + (seen ? 0 : 1) + qs, { mode: "no-cors", keepalive: true }).catch(function () {});
  } catch (e) {}
})();

/* Booking funnel: book page opened, time picked, Pay pressed. Once per visitor per day, no personal data. */
function fiEv(e) {
  if (!BOOKING_API) return;
  try {
    const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Lagos" }));
    const day = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(), k = "fi-ev-" + e;
    if (localStorage.getItem(k) === day) return;
    localStorage.setItem(k, day);
    fetch(BOOKING_API + "?action=ev&e=" + e, { mode: "no-cors", keepalive: true }).catch(function () {});
  } catch (x) {}
}

/* Live services (names, prices, on/off) and promotions, both set in the admin.
   fiServices(cb): cb(list, promos) with the switched-on services and current promotions, or cb(null) if they can't be loaded.
   Also updates static price tags marked data-svc-price="id", hides cards marked data-svc="id" that are switched off,
   and fills every element marked data-promo="…" from the current promotion (see fiPromoUI). */
var FI_PROMOS = [], FI_SVCS = [];
function fiToday() {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Lagos" }));
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
// The promotion that covers this visit date and pass, or null.
function fiPromoFor(date, passId) {
  return (FI_PROMOS || []).find(function (p) {
    return date >= p.from && date <= p.to && (!p.passes || !p.passes.length || p.passes.indexOf(passId) >= 0);
  }) || null;
}
// The promotion to advertise now: the one running today, else the next one coming up.
function fiPromoNow() {
  const today = fiToday();
  return (FI_PROMOS || []).filter(function (p) { return p.to >= today; })
    .sort(function (a, b) { return a.from < b.from ? -1 : 1; })[0] || null;
}
function fiPromoWords(p) {
  if (!p) return null;
  const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const ML = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const d = function (s) { return { y: +s.slice(0, 4), m: +s.slice(5, 7) - 1, d: +s.slice(8, 10) }; };
  const a = d(p.from), b = d(p.to);
  const short = a.m === b.m ? a.d + " – " + b.d + " " + M[b.m] : a.d + " " + M[a.m] + " – " + b.d + " " + M[b.m];
  const long = a.m === b.m ? a.d + " – " + b.d + " " + ML[b.m] + " " + b.y : a.d + " " + ML[a.m] + " – " + b.d + " " + ML[b.m] + " " + b.y;
  const range = a.m === b.m ? a.d + " to " + b.d + " " + ML[b.m] + " " + b.y : a.d + " " + ML[a.m] + " to " + b.d + " " + ML[b.m] + " " + b.y;
  const svcs = FI_SVCS || [];
  const names = (p.passes || []).map(function (id) { const s = svcs.find(function (x) { return x.id === id; }); return s ? s.name : null; }).filter(Boolean);
  let passes;
  if (!p.passes || !p.passes.length || (svcs.length && names.length >= svcs.length)) passes = "every visit";
  else if (!names.length) passes = "selected passes";
  else passes = "the " + (names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1]);
  const others = svcs.filter(function (s) { return p.passes && p.passes.length && p.passes.indexOf(s.id) < 0; }).map(function (s) { return s.name; });
  const end = new Date(p.to + "T20:00:00+01:00"), left = Math.ceil((end - new Date()) / 864e5);
  const started = fiToday() >= p.from;
  return { p: p, name: p.name, pct: p.pct, passes: passes, others: others, short: short, long: long, range: range, started: started,
    left: !started ? "Starts " + a.d + " " + M[a.m] : left > 1 ? left + " days left" : left === 1 ? "Last day!" : "" };
}
function fiPromoUI() {
  const w = fiPromoWords(fiPromoNow());
  const set = function (sel, fn) { document.querySelectorAll('[data-promo="' + sel + '"]').forEach(fn); };
  try {
    document.querySelectorAll("[data-promo-wrap]").forEach(function (el) { el.hidden = !w; });
    if (w) {
      set("pct", function (el) { el.textContent = w.pct + "%"; });
      set("big", function (el) { el.innerHTML = w.pct + "<span>%</span>"; });
      set("name", function (el) { el.textContent = w.name; });
      set("line", function (el) { el.textContent = w.pct + "% off " + w.passes + ", " + w.long + "."; });
      set("dates", function (el) { el.textContent = w.short; });
      set("left", function (el) { el.textContent = w.left; el.hidden = !w.left; });
      set("badge", function (el) { el.innerHTML = w.pct + "%<b>off!</b>"; });
      document.querySelectorAll("[data-promo-aria]").forEach(function (el) { el.setAttribute("aria-label", w.name + ": " + w.pct + "% off " + w.passes + ", " + w.short); });
      set("title", function (el) { el.textContent = w.name + (w.started ? " is on" : " is coming"); });
      set("ring", function (el) {
        let t = (w.name + " ✦ " + w.short + " ✦ " + w.passes.replace(/^the /, "") + " ✦ ").toUpperCase();
        if (t.length > 40) t = (w.name + " ✦ " + w.short + " ✦ ").toUpperCase();
        if (t.length > 40) t = (w.pct + "% OFF ✦ " + w.short + " ✦ ").toUpperCase();
        el.textContent = t;
      });
      set("faq", function (el) {
        el.textContent = w.pct + "% off " + w.passes + " from " + w.range + "." +
          (w.others.length ? " It doesn't apply to the " + (w.others.length === 1 ? w.others[0] : w.others.slice(0, -1).join(", ") + " or " + w.others[w.others.length - 1]) + "." : "") +
          " The discount is applied automatically when you book for a date in that period.";
      });
      set("faqq", function (el) { el.textContent = "What is the " + w.name + " offer?"; });
    }
    if (window.onFiPromo) window.onFiPromo(w);
  } catch (e) {}
}
function fiServices(cb) {
  if (!BOOKING_API) { cb && cb(null); return; }
  const use = function (data) {
    const list = data.services;
    FI_SVCS = list; FI_PROMOS = data.promos || [];
    try {
      document.querySelectorAll("[data-svc-price]").forEach(function (el) {
        const s = list.find(function (x) { return x.id === el.dataset.svcPrice; });
        if (s) el.textContent = "₦" + Math.round(s.price).toLocaleString("en-NG");
      });
      document.querySelectorAll("[data-svc]").forEach(function (el) {
        el.hidden = !list.some(function (x) { return x.id === el.dataset.svc; });
      });
    } catch (e) {}
    fiPromoUI();
    cb && cb(list, FI_PROMOS);
  };
  // Show the last known data straight away, then always check for changes made in the admin.
  let shown = "";
  try {
    const c = localStorage.getItem("fi-svc3");
    if (c) { shown = c; use(JSON.parse(c)); }
  } catch (e) {}
  fetch(BOOKING_API + "?action=services", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok || !Array.isArray(j.services)) throw 0;
    const fresh = JSON.stringify({ services: j.services, promos: j.promos || [] });
    try { localStorage.setItem("fi-svc3", fresh); } catch (e) {}
    if (fresh !== shown) use(JSON.parse(fresh));
  }).catch(function () { if (!shown) cb && cb(null); });
}
document.addEventListener("DOMContentLoaded", function () {
  if (document.querySelector("[data-svc-price],[data-svc],[data-promo],[data-promo-wrap]") && !window.FI_SVC_MANUAL) fiServices();
});
