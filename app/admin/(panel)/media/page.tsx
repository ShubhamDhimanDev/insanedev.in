import Link from "next/link";
import { deleteMediaAction, updateMediaAction } from "../../actions";
import { MediaUploader } from "./MediaUploader";
import { PageHead } from "../../_components/bits";
import { AdminForm, Confirm, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { listMedia } from "@/lib/server/media";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  await requireAdmin();
  const sp = await searchParams;
  const unusedOnly = sp.show === "unused";
  const items = await listMedia({ unusedOnly });
  return (
    <>
      <PageHead title="Images">Your image library for blog posts. Claude can see these, pick an unused one for a new post and set it as the cover.</PageHead>
      {typeof sp.error === "string" ? <p className="adm-msg adm-msg-err mb-4">{sp.error}</p> : null}
      <MediaUploader />

      <nav className="adm-tabs mt-6" aria-label="Filter">
        <Link href="/admin/media" aria-current={!unusedOnly ? "page" : undefined}>
          All
        </Link>
        <Link href="/admin/media?show=unused" aria-current={unusedOnly ? "page" : undefined}>
          Not used yet
        </Link>
      </nav>

      {items.length === 0 ? (
        <p className="text-muted">{unusedOnly ? "Every image is used in a post." : "No images yet. Upload some above."}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((m) => (
            <div key={m.id} className="adm-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${m.url}?size=thumb`} alt={m.alt} width={m.width ? 480 : undefined} className="w-full rounded-lg" loading="lazy" />
              <p className="adm-mono mt-3 text-xs break-all text-muted">{m.url}</p>
              <p className="text-xs text-muted">
                {m.width}×{m.height} · {Math.round(m.bytes / 1024)} KB ·{" "}
                {m.usedIn.length ? (
                  <>
                    used in{" "}
                    {m.usedIn.map((p, i) => (
                      <span key={p.id}>
                        {i ? ", " : ""}
                        <Link className="link" href={p.href}>
                          {p.title}
                        </Link>
                      </span>
                    ))}
                  </>
                ) : (
                  "not used yet"
                )}
              </p>
              <AdminForm action={updateMediaAction} className="mt-3">
                <input type="hidden" name="id" value={m.id} />
                <TextField name="alt" label="Alt text" defaultValue={m.alt} maxLength={200} hint="Describes the picture for screen readers and search engines." />
                <TextArea name="note" label="What it shows (for Claude)" rows={2} defaultValue={m.note} maxLength={400} />
                <div>
                  <SubmitButton>Save</SubmitButton>
                </div>
              </AdminForm>
              <div className="mt-3">
                <Confirm label="Delete">
                  <form action={deleteMediaAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <p className="text-sm">Delete this image for good? It is refused while a post or the site share image still uses it. If it came from an image prompt, that prompt goes back to the queue.</p>
                    <button className="btn btn-outline btn-sm">Yes, delete</button>
                  </form>
                </Confirm>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
