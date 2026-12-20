"use client";

import { useState, type ReactNode } from "react";
import { ThemeToggle } from "./ThemeToggle";

type Link = { href: string; label: string };

/**
 * The inset glass bar: logo on the left, links in the middle, theme toggle,
 * CTA (desktop) and menu button (phones) on the right. The opened phone
 * panel is a sibling of the bar, not a child: the bar has backdrop-filter,
 * which would otherwise become the panel's containing block and squash it.
 * Closes when a link is chosen or Escape is pressed.
 */
export function NavBar({ links, cta, book, logo }: { links: readonly Link[]; cta: Link; book?: Link; logo: ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <div
        className="nav-glass flex items-center justify-between gap-4 rounded-[22px] py-2 pl-5 pr-2"
        onKeyDown={(e) => e.key === "Escape" && close()}
      >
        {logo}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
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
          <a href={cta.href} className="btn btn-primary btn-sm hidden whitespace-nowrap md:inline-flex" data-track="cta_click" data-track-where="nav">
            {cta.label}
          </a>
          <button
            type="button"
            className="btn btn-primary btn-sm md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      {open ? (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="nav-glass nav-glass-solid absolute left-6 right-6 top-full mt-3 rounded-3xl px-5 pb-5 pt-1 md:hidden"
          onKeyDown={(e) => e.key === "Escape" && close()}
        >
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.href} className="border-b border-line">
                <a href={l.href} onClick={close} className="block py-4 text-xl font-semibold">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <a href={cta.href} onClick={close} className="btn btn-primary mt-5 w-full" data-track="cta_click" data-track-where="mobile-menu">
            {cta.label}
          </a>
          {book ? (
            <a
              href={book.href}
              rel="noopener"
              onClick={close}
              className="btn btn-outline mt-3 w-full"
              data-track="booking_click"
              data-track-where="mobile-menu"
            >
              {book.label} <span aria-hidden="true">↗</span>
            </a>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
