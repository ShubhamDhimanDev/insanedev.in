import "server-only";
import { isIP } from "node:net";
import path from "node:path";
import maxmind, { type CountryResponse, type Reader } from "maxmind";

/** This database stores just { country_code } per network. */
type CountryRecord = { country_code?: string };

/**
 * Country of a visitor, as a two-letter code. No third-party service and no cost:
 *  1. If the host or CDN already says (a header such as cf-ipcountry), use that.
 *  2. Otherwise look the IP up in a small local database (public domain, built from the
 *     regional internet registries; ships in node_modules/@ip-location-db).
 * The IP is looked up and then forgotten: only the country code is stored.
 * Country is a best guess: VPNs, company networks and CDN addresses can show another country.
 */

const COUNTRY_HEADERS = ["cf-ipcountry", "x-vercel-ip-country", "cloudfront-viewer-country", "x-country-code", "x-geoip-country", "x-appengine-country", "x-geo-country"];
const NOT_A_COUNTRY = new Set(["XX", "T1", "ZZ", "A1", "A2", "O1", "EU", "AP"]);

const DB_FILE = "node_modules/@ip-location-db/geo-whois-asn-country-mmdb/geo-whois-asn-country.mmdb";
const g = globalThis as unknown as { __idGeo?: Promise<Reader<CountryResponse> | null> };

function reader() {
  g.__idGeo ??= maxmind
    .open<CountryResponse>(path.join(/*turbopackIgnore: true*/ process.cwd(), DB_FILE))
    .catch((err) => {
      console.error("[geo] country database not available:", err instanceof Error ? err.message : "unknown error");
      return null; // no country, but nothing else breaks
    });
  return g.__idGeo;
}

/** False for addresses that cannot be looked up: loopback, private networks, link-local, multicast, reserved. */
export function isPublicIp(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // carrier-grade NAT
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 192 && b === 0) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
    return true;
  }
  if (v === 6) {
    const low = ip.toLowerCase();
    const mapped = low.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicIp(mapped[1]);
    if (low === "::" || low === "::1") return false;
    if (/^f[cd]/.test(low) || /^fe[89ab]/.test(low) || low.startsWith("ff")) return false;
    return true;
  }
  return false;
}

export async function countryOf(headers: Headers, ip: string): Promise<string | null> {
  for (const h of COUNTRY_HEADERS) {
    const v = headers.get(h)?.trim().toUpperCase();
    if (v && /^[A-Z]{2}$/.test(v) && !NOT_A_COUNTRY.has(v)) return v;
  }
  if (!isPublicIp(ip)) return null;
  const db = await reader();
  if (!db) return null;
  try {
    const code = (db.get(ip) as unknown as CountryRecord | null)?.country_code?.toUpperCase();
    return code && /^[A-Z]{2}$/.test(code) && !NOT_A_COUNTRY.has(code) ? code : null;
  } catch {
    return null;
  }
}

const names = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
};
