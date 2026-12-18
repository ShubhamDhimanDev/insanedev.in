"use client";

import { useEffect, useRef } from "react";

/**
 * Server-renders the final number (so it is correct without JS and for
 * search), then counts up from 0 the first time it scrolls into view, only
 * when <html> has "motion-ok". Updates the DOM directly: no re-renders.
 */
export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !document.documentElement.classList.contains("motion-ok")) return;

    el.textContent = `0${suffix}`;
    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const dur = 1100;
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${Math.round(to * eased)}${suffix}`;
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = `${to}${suffix}`;
    };
  }, [to, suffix]);

  return (
    <span ref={ref} suppressHydrationWarning>
      {to}
      {suffix}
    </span>
  );
}
