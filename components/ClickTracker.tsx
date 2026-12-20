"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { track, visitSource } from "@/lib/analytics";

let lastPageview = ""; // React dev mode runs effects twice; send one pageview per route

/**
 * Page view, section views and clicks.
 * - One "pageview" per load, with referrer host and UTM tags.
 * - One "section_view" the first time each section is scrolled into view.
 * - Any element with data-track="event_name" reports a click; optional
 *   data-track-where and data-track-label become props.
 */
export function ClickTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith("/admin")) return; // never count the admin panel
    if (lastPageview !== pathname) {
      lastPageview = pathname;
      track("pageview", visitSource());
    }

    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting || seen.has(en.target.id)) continue;
          seen.add(en.target.id);
          track("section_view", { section: en.target.id });
          io.unobserve(en.target);
        }
      },
      // A section counts as seen when it crosses the middle of the screen (works for tall sections too).
      { rootMargin: "-40% 0px -40% 0px" },
    );
    document.querySelectorAll("main section[id]").forEach((el) => io.observe(el));

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-track]");
      if (!el) return;
      const props: Record<string, string> = {};
      if (el.dataset.trackWhere) props.where = el.dataset.trackWhere;
      if (el.dataset.trackLabel) props.label = el.dataset.trackLabel;
      track(el.dataset.track!, props);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      io.disconnect();
    };
  }, [pathname]);
  return null;
}
