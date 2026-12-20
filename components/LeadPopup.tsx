import { getSettings } from "@/lib/content";
import { LeadPopupClient } from "./LeadPopupClient";

/**
 * The enquiry popup. Words, delay and on/off come from the admin panel
 * (Lead popup page); the booking link comes from the Booking link page.
 * Renders nothing while it is switched off.
 */
export async function LeadPopup() {
  const { popup, booking } = await getSettings();
  if (!popup.enabled) return null;
  const book = booking.enabled && booking.url ? { url: booking.url, label: booking.label } : null;
  return <LeadPopupClient popup={popup} book={book} />;
}
