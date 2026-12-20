"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { CONSENT_EVENT, CONSENT_KEY, getConsent, setConsent } from "@/lib/consent";

function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
// "hidden" on the server and until the browser has been asked, so a returning visitor never sees a flash.
const snapshot = () => getConsent() ?? "ask";
const serverSnapshot = () => "hidden";

/** Small notice at the bottom of public pages. Asks once; the answer is remembered in this browser. */
export function CookieBanner() {
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const pathname = usePathname();
  if (state !== "ask" || pathname.startsWith("/admin")) return null;
  return (
    <section aria-label="Cookies and privacy" className="cookie-banner" data-key={CONSENT_KEY}>
      <p className="cookie-text">
        <strong>Cookies.</strong> This site sets no tracking or advertising cookies. It counts visits anonymously (no IP address stored) to see which pages help. Accept, or decline and your visits are not counted.{" "}
        <a href="/privacy" className="link">
          Privacy policy
        </a>
      </p>
      <div className="cookie-actions">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setConsent("declined")}>
          Decline
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setConsent("accepted")}>
          Accept
        </button>
      </div>
    </section>
  );
}
