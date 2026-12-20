"use client";

import { resetConsent } from "@/lib/consent";

/** Footer link that reopens the cookie notice. */
export function CookieSettings() {
  return (
    <button type="button" className="hover:text-text" onClick={resetConsent}>
      Cookie settings
    </button>
  );
}
