"use client";

import { useState } from "react";

type Link = { href: string; label: string };

/** Mobile-only nav toggle. Closes when a link is chosen or Escape is pressed. */
export function MobileMenu({ links, cta }: { links: readonly Link[]; cta: Link }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="md:hidden" onKeyDown={(e) => e.key === "Escape" && close()}>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "Close" : "Menu"}
      </button>
      {open ? (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="absolute left-0 right-0 top-full border-b border-line bg-bg px-6 pb-6 pt-2"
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
          <a href={cta.href} onClick={close} className="btn btn-primary mt-6 w-full" data-track="cta_click" data-track-where="mobile-menu">
            {cta.label}
          </a>
        </nav>
      ) : null}
    </div>
  );
}
