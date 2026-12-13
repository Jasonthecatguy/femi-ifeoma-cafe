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
    fetch(BOOKING_API + "?action=hit&v=" + (seen ? 0 : 1) + "&src=" + src, { mode: "no-cors", keepalive: true }).catch(function () {});
  } catch (e) {}
})();
