import { SITE } from "@/lib/site";

export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <a href="#top" className={`${className} font-extrabold tracking-[-0.04em]`} aria-label={`${SITE.brand}, home`}>
      {SITE.brand}
      <span className="logo-dot">.</span>
    </a>
  );
}
