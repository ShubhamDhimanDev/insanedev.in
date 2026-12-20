/** Deterministic (UTC) date text, so a page renders the same at build time and on the server. */
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
