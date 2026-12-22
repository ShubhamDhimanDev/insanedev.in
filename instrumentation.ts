/** Runs once when the server starts. `next build` and `next dev` do not start the daily jobs. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { startDailyBackups } = await import("@/lib/server/backups");
    startDailyBackups();
    const { startImageMover } = await import("@/lib/server/image-files");
    startImageMover();
  }
}
