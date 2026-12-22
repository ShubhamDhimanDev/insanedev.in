import "server-only";
import { sqlTime } from "./db";

/** Outreach sent after this moment counts towards the daily limit, also when its record is in the Trash. */
export const outreachCountedSince = () => sqlTime(new Date(Date.now() - 86_400_000));
