/**
 * The visitor's choice on the cookie banner, kept in this browser only (localStorage).
 * "accepted" or "declined" (declined = the site does not count this visitor's visits).
 * The site sets no tracking cookies either way: the banner is about the anonymous visit counter.
 */
export const CONSENT_KEY = "cookie-consent";
export const CONSENT_EVENT = "consent-change";
export type Consent = "accepted" | "declined";

export function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "accepted" || v === "declined" ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(v: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, v);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** Forget the choice, so the banner asks again ("Cookie settings" link in the footer). */
export function resetConsent() {
  try {
    localStorage.removeItem(CONSENT_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}
