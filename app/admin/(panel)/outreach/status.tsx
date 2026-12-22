import { Badge } from "../../_components/bits";
import type { QueuedMail } from "@/lib/server/mailqueue";

/** The status pill: sent, discarded, archived, failed (the last try did not work, you can send again) or waiting. */
export function OutreachStatus({ mail }: { mail: QueuedMail }) {
  const s = mail.status !== "pending" ? mail.status : mail.archivedAt ? "archived" : mail.error ? "failed" : "waiting";
  return <Badge kind={s}>{s}</Badge>;
}
