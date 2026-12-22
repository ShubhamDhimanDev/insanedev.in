import { isAdmin } from "@/lib/server/auth";
import { readReferenceFile } from "@/lib/server/image-prompts";

/** Serves a reference picture to the signed-in owner only. ?download makes the browser save it. */
export async function GET(req: Request, ctx: RouteContext<"/admin/image-prompts/reference/[id]">) {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });
  const { id } = await ctx.params;
  const file = await readReferenceFile(id).catch(() => null);
  if (!file) return new Response("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.has("download");
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(file.data.length),
      "Cache-Control": "private, max-age=3600",
      // The stored name is a plain slug plus .png, so it is safe in a header.
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${file.filename}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
