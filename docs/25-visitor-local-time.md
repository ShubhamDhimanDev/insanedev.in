# Dates and times in the visitor's time zone

Every date or time on the public site is shown in the visitor's own time zone (blog list, home "Latest posts", post header, comments). `components/LocalTime.tsx` does it.

- The server and the prerendered page cannot know the visitor's zone, so they render UTC. The browser swaps in the local time as soon as the page loads (`useSyncExternalStore`, so React reports no hydration mismatch). Search engines and anyone without JavaScript see the UTC date.
- Posts show a date; comments show a date and time with the zone name (for example "21 Dec 2026, 04:15 GMT+5:30"). Hovering a comment time shows the UTC value. The visitor's browser language picks the date style.
- `<time dateTime>` always carries the exact UTC value. Structured data (JSON-LD), the RSS feed and the sitemap stay in UTC on purpose: those formats require it.
- The admin panel is unchanged: it shows UTC, labelled "UTC".
- A post published at 22:30 UTC shows as the next day to visitors ahead of UTC. That is the conversion working, not a bug.
