/**
 * Browser, operating system and device type from the User-Agent header.
 * Only family names are kept ("Chrome", "Windows"), never versions and never the raw string:
 * fewer details means less that could identify anyone, and Chrome hides exact OS versions anyway.
 */

export type Device = "mobile" | "tablet" | "desktop" | "bot";
export type Browser = "Chrome" | "Safari" | "Firefox" | "Edge" | "Opera" | "Samsung Internet" | "Facebook app" | "Instagram app" | "LinkedIn app" | "Internet Explorer" | "Other";
export type OS = "Windows" | "macOS" | "iOS" | "Android" | "Linux" | "ChromeOS" | "Other";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|whatsapp\/|curl|wget|python-requests|go-http-client/i;

export function deviceFromUa(ua: string): Device {
  if (BOT.test(ua)) return "bot";
  if (/iPad|Tablet|PlayBook|Silk\//i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return "tablet";
  return /Mobile|iPhone|iPod|Android/i.test(ua) ? "mobile" : "desktop";
}

export function browserFromUa(ua: string): Browser {
  // In-app browsers first: they also say "Chrome" or "Safari".
  if (/FBAN|FBAV|FB_IAB/.test(ua)) return "Facebook app";
  if (/Instagram/.test(ua)) return "Instagram app";
  if (/LinkedInApp/.test(ua)) return "LinkedIn app";
  if (/Edg(e|A|iOS)?\//.test(ua)) return "Edge";
  if (/OPR\/|OPT\/|Opera/.test(ua)) return "Opera";
  if (/SamsungBrowser/.test(ua)) return "Samsung Internet";
  if (/Firefox\/|FxiOS/.test(ua)) return "Firefox";
  if (/Chrome\/|CriOS/.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  if (/MSIE|Trident/.test(ua)) return "Internet Explorer";
  return "Other";
}

export function osFromUa(ua: string): OS {
  if (/Windows/.test(ua)) return "Windows";
  if (/Android/.test(ua)) return "Android"; // before Linux: Android UAs say "Linux" too
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS"; // before macOS: they say "like Mac OS X"
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Macintosh|Mac OS X/.test(ua)) return "macOS";
  if (/Linux|X11/.test(ua)) return "Linux";
  return "Other";
}
