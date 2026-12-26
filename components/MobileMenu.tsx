"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SITE } from "@/lib/site";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

type Link = { href: string; label: string };

/**
 * The inset glass bar: logo on the left, links in the middle, theme toggle and
 * buttons on the right. Below 1024px the links collapse into a full-screen menu
 * that opens with a circular reveal from the menu button; the links slide up one
 * after another. The menu is portalled to <body> (the bar has backdrop-filter,
 * which would otherwise trap a fixed child inside the bar), closes on Escape, a
 * link click or when the window grows to desktop size, and keeps focus inside
 * while it is open. With reduced motion it just fades.
 */
export function NavBar({ links, cta, book, logo }: { links: readonly Link[]; cta: Link; book?: Link; logo: ReactNode }) {
  const [open, setOpen] = useState(false);
  // false while rendering on the server, true in the browser (the menu is portalled to <body>).
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const toggle = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }, []);

  // Lock page scroll while open; move focus in; leave when the window becomes desktop-sized.
  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add("menu-lock");
    const t = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 60);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener("change", onChange);
      document.documentElement.classList.remove("menu-lock");
    };
  }, [open]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    const items = panel.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
    if (!items?.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const burger = (
    <span className="burger" aria-hidden="true">
      <i />
      <i />
    </span>
  );

  return (
    <>
      <div className="nav-glass flex items-center justify-between gap-2 rounded-[26px] sm:gap-4 py-2 pl-5 pr-2">
        {logo}
        <nav aria-label="Primary" className="hidden items-center lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="nav-link">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {book ? (
            <a href={book.href} rel="noopener" className="btn btn-outline btn-sm hidden whitespace-nowrap xl:inline-flex" data-track="booking_click" data-track-where="nav">
              {book.label} <span aria-hidden="true">↗</span>
            </a>
          ) : null}
          <a href={cta.href} className="btn btn-primary btn-sm hidden whitespace-nowrap lg:inline-flex" data-track="cta_click" data-track-where="nav">
            {cta.label}
          </a>
          <button
            ref={toggle}
            type="button"
            className="btn btn-primary btn-sm menu-btn lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen(true)}
          >
            {burger}
            Menu
          </button>
        </div>
      </div>

      {mounted
        ? createPortal(
            <div
              id="mobile-menu"
              ref={panel}
              className="mmenu"
              data-open={open}
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              inert={!open}
              onKeyDown={onKeyDown}
            >
              <div className="mmenu-top">
                <span onClick={() => setOpen(false)}>
                  <Logo className="text-xl" href="/#top" />
                </span>
                <div className="flex items-center gap-1.5">
                  <ThemeToggle />
                  <button ref={closeBtn} type="button" className="btn btn-primary btn-sm menu-btn" aria-expanded={open} aria-controls="mobile-menu" onClick={close}>
                    {burger}
                    Close
                  </button>
                </div>
              </div>

              <nav aria-label="Mobile" className="mmenu-nav">
                <ol className="mmenu-links">
                  {links.map((l, i) => (
                    <li key={l.href} style={{ "--i": i } as React.CSSProperties}>
                      <a href={l.href} onClick={() => setOpen(false)}>
                        <span className="mmenu-n" aria-hidden="true">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="mmenu-t">{l.label}</span>
                        <span className="mmenu-a" aria-hidden="true">
                          ↗
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>

              <div className="mmenu-foot" style={{ "--i": links.length } as React.CSSProperties}>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <a href={cta.href} onClick={() => setOpen(false)} className="btn btn-primary flex-1" data-track="cta_click" data-track-where="mobile-menu">
                    {cta.label}
                  </a>
                  {book ? (
                    <a href={book.href} rel="noopener" onClick={() => setOpen(false)} className="btn btn-outline flex-1" data-track="booking_click" data-track-where="mobile-menu">
                      {book.label} <span aria-hidden="true">↗</span>
                    </a>
                  ) : null}
                </div>
                <p className="mmenu-meta">
                  <a href={`mailto:${SITE.email}`} data-track="email_click" data-track-where="mobile-menu">
                    {SITE.email}
                  </a>
                  <span aria-hidden="true">·</span>
                  <a href={SITE.github} rel="noopener">
                    GitHub
                  </a>
                  <span aria-hidden="true">·</span>
                  <a href={SITE.linkedin} rel="noopener">
                    LinkedIn
                  </a>
                </p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
