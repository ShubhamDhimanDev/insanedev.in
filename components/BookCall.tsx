import type { ReactNode } from "react";
import { getSettings } from "@/lib/content";

/**
 * "Book a free call" button. The link is set in the admin panel (Booking link
 * page) or by Claude; this renders nothing until it is switched on and has a
 * URL, so every place that uses it stays tidy while it is empty.
 *
 * `where` labels the click in Analytics (data-track-where) so you can see which
 * spot on the site brings in bookings.
 */
export async function BookCall({
  where,
  className = "btn btn-outline",
  children,
}: {
  where: string;
  className?: string;
  children?: ReactNode;
}) {
  const { booking } = await getSettings();
  if (!booking.enabled || !booking.url) return null;
  return (
    <a href={booking.url} rel="noopener" className={className} data-track="booking_click" data-track-where={where}>
      {children ?? booking.label} <span aria-hidden="true">↗</span>
    </a>
  );
}
