import { isAdmin } from "@/lib/server/auth";
import { leadsToCsv } from "@/lib/server/leads";

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  return new Response(await leadsToCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="leads.csv"',
      "Cache-Control": "no-store",
    },
  });
}
