import { readMediaFile } from "@/lib/server/media";

/**
 * Serves a library image: /media/<id>/<any-name>.webp (the name is only for people and search
 * engines; the id decides). ?size=thumb gives the small copy. The bytes of an id never change,
 * so browsers and CDNs may keep it forever.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path } = await ctx.params;
  const id = path[0];
  if (!id || !UUID.test(id)) return new Response("Not found", { status: 404 });

  const size = new URL(req.url).searchParams.get("size") === "thumb" ? "thumb" : "full";
  const etag = `"${id}-${size}"`;
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag } });

  const file = await readMediaFile(id, size).catch(() => null);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(file.data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
