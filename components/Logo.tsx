import { SITE } from "@/lib/site";

// Logo 01 (solid dark): the iD mark on a graphite tile. Same geometry as
// design/logos/01-solid-dark.svg. The i stem is the D's left wall and its dot
// is the D's top-left corner. The tile stays dark in both themes.
function LogoMark() {
  return (
    <svg
      viewBox="0 0 240 240"
      className="h-[1.5em] w-[1.5em] shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="240" height="240" rx="56" fill="#111214" />
      <g transform="translate(120 120) scale(1.25) translate(-100 -129.5)">
        <path
          fill="#F2F3F4"
          d="M30 97H56V200H30ZM67 60H100A70 70 0 0 1 100 200H67V174H100A44 44 0 0 0 100 86H67Z"
        />
        <circle cx="43" cy="73" r="14" fill="#C6F432" />
      </g>
    </svg>
  );
}

export function Logo({ className = "text-2xl", href = "#top" }: { className?: string; href?: string }) {
  return (
    <a
      href={href}
      className={`${className} inline-flex items-center gap-[0.4em] font-extrabold tracking-[-0.04em]`}
      aria-label={`${SITE.brand}, home`}
    >
      <LogoMark />
      <span>
        {SITE.brand}
        <span className="logo-dot">.</span>
      </span>
    </a>
  );
}
