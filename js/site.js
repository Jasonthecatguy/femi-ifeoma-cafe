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

/* Live services (names, prices, on/off) set on the admin Services page.
   fiServices(cb): cb(list) with the switched-on services, or cb(null) if they can't be loaded.
   Also updates any static price tags marked data-svc-price="id" and hides cards marked data-svc="id" that are switched off. */
function fiServices(cb) {
  if (!BOOKING_API) { cb && cb(null); return; }
  const use = function (list) {
    try {
      document.querySelectorAll("[data-svc-price]").forEach(function (el) {
        const s = list.find(function (x) { return x.id === el.dataset.svcPrice; });
        if (s) el.textContent = "₦" + Math.round(s.price).toLocaleString("en-NG");
      });
      document.querySelectorAll("[data-svc]").forEach(function (el) {
        el.hidden = !list.some(function (x) { return x.id === el.dataset.svc; });
      });
    } catch (e) {}
    cb && cb(list);
  };
  // Show the last known list straight away, then always check for changes made in the admin.
  let shown = "";
  try {
    const c = localStorage.getItem("fi-svc2");
    if (c) { shown = c; use(JSON.parse(c)); }
  } catch (e) {}
  fetch(BOOKING_API + "?action=services", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok || !Array.isArray(j.services)) throw 0;
    const fresh = JSON.stringify(j.services);
    try { localStorage.setItem("fi-svc2", fresh); } catch (e) {}
    if (fresh !== shown) use(j.services);
  }).catch(function () { if (!shown) cb && cb(null); });
}
document.addEventListener("DOMContentLoaded", function () {
  if (document.querySelector("[data-svc-price],[data-svc]") && !window.FI_SVC_MANUAL) fiServices();
});
