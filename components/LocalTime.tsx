"use client";

import { useSyncExternalStore } from "react";
import { formatDate } from "@/lib/format";

const subscribe = () => () => {};

function format(iso: string, withTime: boolean, locale?: string, timeZone?: string) {
  const d = new Date(iso);
  return withTime
    ? d.toLocaleString(locale, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone })
    : d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone });
}

/**
 * A date (or date and time) shown in the visitor's own time zone and language.
 * The server and the prerendered page can't know the visitor's zone, so they
 * render UTC; the browser swaps in the local time as soon as the page loads
 * (useSyncExternalStore avoids a hydration mismatch). The UTC value stays in
 * `dateTime` for search engines and in the tooltip for anyone curious.
 */
export function LocalTime({ iso, withTime = false, className }: { iso: string; withTime?: boolean; className?: string }) {
  const utc = withTime ? format(iso, true, "en-GB", "UTC") : formatDate(iso);
  const text = useSyncExternalStore(
    subscribe,
    () => format(iso, withTime),
    () => utc,
  );
  return (
    <time dateTime={iso} className={className} title={withTime ? `${utc}` : undefined}>
      {text}
    </time>
  );
}
