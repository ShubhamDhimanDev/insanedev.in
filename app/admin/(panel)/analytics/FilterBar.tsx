"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { analyticsHref, FILTER_KEYS, FILTER_LABELS, PAGE_GROUPS, type AnalyticsFilters, type FilterKey } from "@/lib/analytics-filter";

type Option = { value: string; label: string };
type Range = { days: number } | { from: string; to: string };

/** One select per filter, applied as soon as you choose, plus two dates with their own button. */
export function FilterBar({ range, from, to, today, filters, options }: { range: Range; from: string; to: string; today: string; filters: AnalyticsFilters; options: Record<FilterKey, Option[]> }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const go = (href: string) => startTransition(() => router.push(href, { scroll: false }));

  return (
    <div className="adm-filterbar" aria-busy={busy}>
      {FILTER_KEYS.map((key) => {
        const value = filters[key] ?? "";
        const list = key === "page" ? [...PAGE_GROUPS, ...options.page] : options[key];
        return (
          <label key={key}>
            <span>{FILTER_LABELS[key]}</span>
            <select className="adm-input" value={value} data-on={value ? true : undefined} onChange={(e) => go(analyticsHref(range, { ...filters, [key]: e.target.value }))}>
              <option value="">All</option>
              {/* A choice from other dates can be missing from this list; keep it visible. */}
              {value && !list.some((o) => o.value === value) ? <option value={value}>{value}</option> : null}
              {list.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        );
      })}
      <form
        key={`${from}:${to}`}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          go(analyticsHref({ from: String(d.get("from")), to: String(d.get("to")) }, filters));
        }}
      >
        <label>
          <span>From</span>
          <input className="adm-input" type="date" name="from" defaultValue={from} max={today} required />
        </label>
        <label>
          <span>To</span>
          <input className="adm-input" type="date" name="to" defaultValue={to} max={today} required />
        </label>
        <button className="adm-row-btn">Set dates</button>
      </form>
    </div>
  );
}
