import { isAdmin } from "@/lib/server/auth";
import { dbConfigured } from "@/lib/server/db";
import { addReference, uploadImage } from "@/lib/server/image-prompts";
import { MAX_UPLOAD_BYTES } from "@/lib/server/media";

/**
 * One image per request (the uploader sends them one after another). This is a Route Handler
 * rather than a Server Action because Server Actions stop at 1 MB by default. It lives under
 * /admin so the session cookie (which is scoped to /admin) is sent along.
 */

const json = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!(await isAdmin())) return json(401, { ok: false, error: "Not signed in." });
  if (!dbConfigured()) return json(503, { ok: false, error: "The database is not set up." });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 64 * 1024) {
    return json(413, { ok: false, error: `Larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json(400, { ok: false, error: "Could not read the upload." });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json(400, { ok: false, error: "No file was sent." });

  const buffer = Buffer.from(await file.arrayBuffer());
  const referenceFor = String(form.get("referenceFor") ?? "");
  if (referenceFor) {
    const added = await addReference({ buffer, filename: file.name, promptId: referenceFor });
    return added.ok ? json(200, { ok: true }) : json(422, added);
  }

  const r = await uploadImage({
    buffer,
    filename: file.name,
    alt: String(form.get("alt") ?? ""),
    note: String(form.get("note") ?? ""),
    promptId: String(form.get("promptId") ?? "") || undefined,
  });
  return r.ok ? json(200, { ok: true, media: r.media }) : json(422, r);
}
