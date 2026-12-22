import Link from "next/link";
import { deleteMediaAction, updateMediaAction } from "../../actions";
import { MediaUploader } from "./MediaUploader";
import { ActionButton, Popup } from "../../_components/Popup";
import { day, PageHead } from "../../_components/bits";
import { AdminForm, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { CopyButton } from "@/components/CopyButton";
import { requireAdmin } from "@/lib/server/auth";
import { listMedia } from "@/lib/server/media";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  await requireAdmin();
  const sp = await searchParams;
  const unusedOnly = sp.show === "unused";
  const items = await listMedia({ unusedOnly });
  const missing = items.filter((m) => !m.alt).length;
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
        <>
          {missing ? <p className="adm-hint mb-3">{missing === 1 ? "1 image has" : `${missing} images have`} no alt text yet. Add it with View.</p> : null}
          <div className="adm-tiles">
            {items.map((m) => (
              <div key={m.id} className="adm-tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${m.url}?size=thumb`} alt={m.alt} loading="lazy" />
                <div className="min-w-0 text-sm">
                  <p className={`truncate ${m.alt ? "" : "text-muted"}`} title={m.alt || undefined}>
                    {m.alt || "No alt text"}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {m.width} x {m.height} · {m.usedIn.length ? `used in ${m.usedIn.length === 1 ? m.usedIn[0].title : `${m.usedIn.length} places`}` : "not used yet"}
                  </p>
                </div>
                <div className="adm-row-actions">
                  <Popup label="View" title="Image details" ariaLabel={`View ${m.alt || m.filename}`}>
                    <a href={m.url} target="_blank" rel="noopener">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`${m.url}?size=thumb`} alt={m.alt} className="w-full max-w-md rounded-lg" />
                    </a>
                    <dl className="adm-facts">
                      <dt>Address</dt>
                      <dd className="adm-mono">{m.url}</dd>
                      <dt>Size</dt>
                      <dd>
                        {m.width} x {m.height} px, {Math.round(m.bytes / 1024)} KB
                      </dd>
                      <dt>Added</dt>
                      <dd>{day(m.createdAt)}</dd>
                      <dt>Used in</dt>
                      <dd>
                        {m.usedIn.length
                          ? m.usedIn.map((p, i) => (
                              <span key={p.id}>
                                {i ? ", " : ""}
                                <Link className="link" href={p.href}>
                                  {p.title}
                                </Link>
                              </span>
                            ))
                          : "Not used yet"}
                      </dd>
                    </dl>
                    <AdminForm action={updateMediaAction}>
                      <input type="hidden" name="id" value={m.id} />
                      <TextField name="alt" label="Alt text" defaultValue={m.alt} maxLength={200} hint="Describes the picture for screen readers and search engines." />
                      <TextArea name="note" label="What it shows (for Claude)" rows={2} defaultValue={m.note} maxLength={400} />
                      <div>
                        <SubmitButton>Save</SubmitButton>
                      </div>
                    </AdminForm>
                  </Popup>
                  <CopyButton text={m.url} label="URL" title="Copy the image URL" className="adm-row-btn adm-copy" />
                  <ActionButton
                    action={deleteMediaAction}
                    fields={{ id: m.id }}
                    ask="Delete this image? It goes to the Trash. It is refused while a post or the site share image still uses it. If it came from an image prompt, that prompt goes back to the queue."
                    className="adm-row-btn adm-row-btn-danger"
                  >
                    Delete
                  </ActionButton>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
