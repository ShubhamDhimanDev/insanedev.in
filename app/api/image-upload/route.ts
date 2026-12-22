import { dbConfigured } from "@/lib/server/db";
import { addReference, uploadImage } from "@/lib/server/image-prompts";
import { MAX_UPLOAD_BYTES } from "@/lib/server/media";
import { rateLimit } from "@/lib/server/rateLimit";
import { claimUpload, readUploadToken, releaseUpload } from "@/lib/server/upload-link";

/**
 * Takes one image file as the raw request body: PUT /api/image-upload?token=…&name=cover.png
 * With a reference link the file is kept with its prompt instead of going into the library.
 * The token comes from the MCP tool create_image_upload_link (15 minutes, one image). The file goes
 * through the same checks and re-encoding as an upload in the admin panel.
 */

const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const tooBig = () => json(413, { ok: false, error: `Larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` });

/** Reads the body, but stops as soon as it is over the limit. */
async function readBody(req: Request): Promise<Buffer | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (req.body) {
    const reader = req.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_UPLOAD_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

export async function PUT(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const params = new URL(req.url).searchParams;
  const claims = readUploadToken(params.get("token") ?? "");
  if (!claims) {
    if (!rateLimit(`image-upload-fail:${ip}`, 20, 10 * 60 * 1000).ok) return json(429, { ok: false, error: "Too many failed attempts." });
    return json(401, { ok: false, error: "This upload link is invalid, expired or already used. Make a new one." });
  }
  if (!dbConfigured()) return json(503, { ok: false, error: "The database is not set up." });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES) return tooBig();
  if (!claimUpload(claims)) return json(401, { ok: false, error: "This upload link was already used. Make a new one." });

  let stored = false;
  try {
    const buffer = await readBody(req);
    if (!buffer) return tooBig();
    const filename = params.get("name") || "image";
    const { promptId, reference } = claims;
    const r = promptId && reference ? await addReference({ buffer, filename, promptId, note: reference.note }) : await uploadImage({ buffer, filename, promptId });
    stored = r.ok;
    return r.ok ? json(200, r) : json(422, r);
  } finally {
    if (!stored) releaseUpload(claims);
  }
}
