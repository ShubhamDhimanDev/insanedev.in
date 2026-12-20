import { getConsent } from "./consent";

type Props = Record<string, string | number | boolean>;

/**
 * Built-in, cookie-free event tracking. Events are POSTed to /api/track,
 * which appends them to a local file (see lib/server/events.ts and
 * docs/18-tracking.md). No third-party script, no server setup.
 *
 * Never put personal data (names, emails, message text) in props.
 */
export function track(event: string, props?: Props) {
  if (typeof window === "undefined") return;
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    // Respect Do Not Track and Global Privacy Control.
    if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return;
    // The visitor pressed Decline on the cookie banner.
    if (getConsent() === "declined") return;

    const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    if (local) {
      console.debug("[track]", event, props ?? "");
      // Local browsing is not recorded unless you opt in: localStorage.setItem("track-local", "1")
      if (!localStorage.getItem("track-local")) return;
    }

    const body = JSON.stringify({ e: event, p: location.pathname, props });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/track", blob)) {
      void fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
    }
  } catch {
    /* tracking must never break the page */
  }
}

/** Where the visit came from: referring site and UTM tags (never the full URL). */
export function visitSource(): Props {
  const out: Props = {};
  try {
    const q = new URLSearchParams(location.search);
    for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
      const v = q.get(k);
      if (v) out[k] = v.slice(0, 60);
    }
    if (document.referrer) {
      const host = new URL(document.referrer).host;
      if (host && host !== location.host) out.ref = host.slice(0, 80);
    }
  } catch {
    /* ignore malformed referrer */
  }
  return out;
}
