import Link from "next/link";
import { createImagePromptAction, deleteImagePromptAction, deleteReferenceAction, setImagePromptStatusAction, updateImagePromptAction } from "../../actions";
import { PromptUpload } from "./PromptUpload";
import { AskClaude } from "../../_components/AskClaude";
import { ActionButton, Popup } from "../../_components/Popup";
import { Badge, day, PageHead, Pager, when } from "../../_components/bits";
import { AdminForm, SelectField, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { CopyButton } from "@/components/CopyButton";
import { IMAGE_PROMPT_STATUSES, IMAGE_USES, imageUseOf, MAX_REFERENCES, promptToCopy, referenceUrl, sizeLabel, type ImagePrompt, type OpenStatus } from "@/lib/image-prompt-types";
import { requireAdmin } from "@/lib/server/auth";
import { imagePromptCounts, listImagePrompts } from "@/lib/server/image-prompts";
import { listPosts } from "@/lib/server/posts";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 25;

const EXAMPLES = [
  "Check which blog posts have no cover image and save an image prompt for each one.",
  "Write an image prompt for the site's share image and save it as a draft.",
  "Use the newly uploaded images from Image prompts as the covers of their blog posts.",
];

type PostOption = { value: string; label: string };

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Every action for one prompt. In the row and again at the bottom of its popup. */
function Actions({ p, posts }: { p: ImagePrompt; posts: PostOption[] }) {
  const move = (status: OpenStatus, label: string) => (
    <ActionButton action={setImagePromptStatusAction} fields={{ id: p.id, status }}>
      {label}
    </ActionButton>
  );
  return (
    <>
      <CopyButton text={promptToCopy(p)} label="Copy" title="Copy the prompt and its size" className={`adm-row-btn adm-copy ${p.image ? "" : "adm-row-btn-primary"}`} />
      {p.image ? <CopyButton text={p.image.url} label="Image URL" title="Copy the image URL" className="adm-row-btn adm-copy" /> : <PromptUpload promptId={p.id} title={p.title} />}
      {p.image ? move("queue", "Back to queue") : p.status === "draft" ? move("queue", "Move to queue") : move("draft", "Back to draft")}
      <Popup label="Edit" title={`Edit: ${p.title}`} ariaLabel={`Edit “${p.title}”`}>
        <AdminForm action={updateImagePromptAction}>
          <input type="hidden" name="id" value={p.id} />
          <Fields p={p} posts={posts} />
          <div>
            <SubmitButton>Save changes</SubmitButton>
          </div>
        </AdminForm>
      </Popup>
      <ActionButton action={deleteImagePromptAction} fields={{ id: p.id }} ask={`Delete the prompt “${p.title}”? It goes to the Trash.${p.image ? " The image stays in your library." : ""}`} className="adm-row-btn adm-row-btn-danger">
        Delete
      </ActionButton>
    </>
  );
}

/** Text with its web addresses made clickable. */
function Linked({ text }: { text: string }) {
  return text.split(/(https?:\/\/[^\s<>()]*[^\s<>().,;:])/).map((part, i) =>
    i % 2 ? (
      <a key={i} className="link" href={part} target="_blank" rel="noopener noreferrer">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

/** Pictures and search hints to give to the image generator along with the prompt. */
function References({ p }: { p: ImagePrompt }) {
  return (
    <section className="adm-refs" aria-label="References">
      <h3>References</h3>
      {p.references ? (
        <p className="adm-pre">
          <Linked text={p.references} />
        </p>
      ) : null}
      {p.referenceFiles.length ? (
        <ul>
          {p.referenceFiles.map((f) => (
            <li key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={referenceUrl(f.id)} alt={f.filename} />
              <div>
                <b>{f.filename}</b>
                <small>
                  {f.width} x {f.height}
                </small>
                {f.note ? (
                  <p>
                    <Linked text={f.note} />
                  </p>
                ) : null}
                <div className="adm-row-actions">
                  <a className="adm-row-btn" href={`${referenceUrl(f.id)}?download`} download={f.filename} aria-label={`Download ${f.filename}`}>
                    Download
                  </a>
                  <ActionButton action={deleteReferenceAction} fields={{ id: f.id }} ask={`Remove the reference “${f.filename}”? It goes to the Trash.`} className="adm-row-btn adm-row-btn-danger">
                    Remove
                  </ActionButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {!p.references && !p.referenceFiles.length ? <p className="text-muted">None. Add a logo or picture if the image generator should follow one.</p> : null}
      {p.referenceFiles.length < MAX_REFERENCES ? (
        <div className="adm-row-actions">
          <PromptUpload promptId={p.id} title={p.title} reference />
        </div>
      ) : null}
    </section>
  );
}

function Details({ p, posts }: { p: ImagePrompt; posts: PostOption[] }) {
  return (
    <>
      <dl className="adm-facts">
        <dt>Status</dt>
        <dd>
          <Badge kind={p.status === "draft" ? undefined : p.status}>{p.status}</Badge>
        </dd>
        <dt>For</dt>
        <dd>
          {imageUseOf(p.use).label}
          {p.post ? (
            <>
              {": "}
              <Link className="link" href={`/admin/posts/${p.post.id}`}>
                {p.post.title}
              </Link>
            </>
          ) : null}
        </dd>
        <dt>Size</dt>
        <dd>{sizeLabel(p.size)}</dd>
        <dt>{p.uploadedAt ? "Uploaded" : "Saved"}</dt>
        <dd>{when(p.uploadedAt ?? p.createdAt)} UTC</dd>
        {p.alt ? (
          <>
            <dt>Alt text</dt>
            <dd>{p.alt}</dd>
          </>
        ) : null}
        {p.note ? (
          <>
            <dt>Shows</dt>
            <dd>{p.note}</dd>
          </>
        ) : null}
      </dl>
      {p.image ? (
        <a href={p.image.url} target="_blank" rel="noopener" className="block max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${p.image.url}?size=thumb`} alt={p.alt || p.title} className="w-full rounded-lg" />
        </a>
      ) : null}
      <p className="adm-pre adm-social-text">{p.prompt}</p>
      <References p={p} />
      <div className="adm-row-actions">
        <Actions p={p} posts={posts} />
      </div>
    </>
  );
}

function Row({ p, posts, showStatus }: { p: ImagePrompt; posts: PostOption[]; showStatus: boolean }) {
  return (
    <tr>
      <td>
        <div className="adm-row-title">
          {p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${p.image.url}?size=thumb`} alt="" loading="lazy" />
          ) : null}
          <div>
            <b>{p.title}</b>
            <small>
              {imageUseOf(p.use).label} · {p.size.replace("x", " x ")}
              {p.references || p.referenceFiles.length ? ` · ${p.referenceFiles.length ? `${p.referenceFiles.length} reference${p.referenceFiles.length > 1 ? "s" : ""}` : "References to find"}` : ""}
            </small>
          </div>
        </div>
      </td>
      {showStatus ? (
        <td data-label="Status">
          <Badge kind={p.status === "draft" ? undefined : p.status}>{p.status}</Badge>
        </td>
      ) : null}
      <td data-label={p.uploadedAt ? "Uploaded" : "Saved"} className="whitespace-nowrap text-muted">
        {day(p.uploadedAt ?? p.createdAt)}
      </td>
      <td className="adm-row-end">
        <div className="adm-row-actions">
          <Popup label="View" title={p.title} ariaLabel={`View “${p.title}”`}>
            <Details p={p} posts={posts} />
          </Popup>
          <Actions p={p} posts={posts} />
        </div>
      </td>
    </tr>
  );
}

/** The same fields for a new prompt and for editing one. */
function Fields({ p, posts }: { p?: ImagePrompt; posts: PostOption[] }) {
  return (
    <>
      <TextField name="title" label="Label (only you see it)" defaultValue={p?.title ?? ""} placeholder="Cover: Cloud vs VM" maxLength={120} />
      <SelectField name="use" label="What is it for?" defaultValue={p?.use ?? "cover"} options={IMAGE_USES.map((u) => ({ value: u.id, label: `${u.label} (${u.size})` }))} />
      <SelectField name="postId" label="Blog post (optional)" defaultValue={p?.post?.id ?? ""} options={[{ value: "", label: "None" }, ...posts]} />
      <TextArea name="prompt" label="Prompt" rows={p ? 9 : 7} defaultValue={p?.prompt ?? ""} hint="What the picture shows, the layout, style and colours, and what to leave out." />
      <TextArea name="references" label="References to find (optional)" rows={2} defaultValue={p?.references ?? ""} maxLength={1000} hint="Logos or pictures to give to the image generator with the prompt: what to search for, or links. You can add image files under View." />
      <TextField name="size" label="Size in pixels" defaultValue={p?.size ?? ""} placeholder="1600x900" hint={p ? undefined : "Empty = the usual size for that use. Added to the prompt when you copy it."} />
      <TextField name="alt" label="Alt text (optional)" defaultValue={p?.alt ?? ""} maxLength={200} hint="Saved on the image when you upload it." />
      <TextArea name="note" label="What it shows, for Claude (optional)" rows={2} defaultValue={p?.note ?? ""} maxLength={400} hint="Helps Claude pick the right image later. Saved on the image when you upload it." />
    </>
  );
}

export default async function ImagePromptsPage({ searchParams }: PageProps<"/admin/image-prompts">) {
  await requireAdmin();
  const sp = await searchParams;
  // The page opens on the queue: the images that are waiting to be made. "all" shows everything.
  const view = sp.status === "all" ? "all" : (IMAGE_PROMPT_STATUSES.find((s) => s === sp.status) ?? "queue");
  const status = view === "all" ? undefined : view;
  const use = IMAGE_USES.find((u) => u.id === sp.use)?.id;
  const askedPage = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = askedPage >= 1 ? askedPage : 1;
  const [counts, { rows, total }, allPosts] = await Promise.all([imagePromptCounts(), listImagePrompts({ status, use, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }), listPosts()]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const posts = allPosts.map((p) => ({ value: p.id, label: p.status === "published" ? p.title : `${p.title} (${p.status})` }));

  const href = (o: { status?: string; use?: string | null; page?: number }) => {
    const q = new URLSearchParams();
    const s = o.status ?? view;
    const u = o.use === undefined ? use : o.use;
    if (s !== "queue") q.set("status", s);
    if (u) q.set("use", u);
    if (o.page && o.page > 1) q.set("page", String(o.page));
    return `/admin/image-prompts${q.size ? `?${q}` : ""}`;
  };
  const tab = (key: typeof view) => (
    <Link key={key} href={href({ status: key })} aria-current={view === key ? "page" : undefined}>
      {cap(key)} <span className="opacity-70">{counts[key]}</span>
    </Link>
  );

  return (
    <>
      <PageHead
        title="Image prompts"
        actions={
          <>
            <AskClaude intro="Claude writes the prompts and saves them here. You can also attach a finished image in the chat and ask Claude to upload it." examples={EXAMPLES} />
            <Popup label="New prompt" title="New image prompt" className="btn btn-primary btn-sm">
              <AdminForm action={createImagePromptAction}>
                <Fields posts={posts} />
                <SelectField
                  name="status"
                  label="Status"
                  defaultValue="queue"
                  options={[
                    { value: "queue", label: "Queue (ready to make)" },
                    { value: "draft", label: "Draft (still working on it)" },
                  ]}
                />
                <div>
                  <SubmitButton>Save prompt</SubmitButton>
                </div>
              </AdminForm>
            </Popup>
          </>
        }
      >
        Copy a prompt, make the image in your image tool, then upload it here. It goes into your image library.
      </PageHead>

      <div className="adm-filters">
        <nav className="adm-tabs" aria-label="Filter by status">
          {tab("queue")}
          {tab("draft")}
          {tab("uploaded")}
          {tab("all")}
        </nav>
        <nav className="adm-tabs adm-tabs-sub" aria-label="Filter by use">
          <Link href={href({ use: null })} aria-current={!use ? "page" : undefined}>
            Any use
          </Link>
          {IMAGE_USES.map((u) => (
            <Link key={u.id} href={href({ use: u.id })} aria-current={use === u.id ? "page" : undefined}>
              {u.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="adm-card adm-list">
        {rows.length === 0 ? (
          <p className="text-muted">
            {counts.all === 0 ? "No prompts yet. Ask Claude to write some, or add one yourself." : view === "queue" && !use ? "The queue is empty: no images are waiting to be made." : "Nothing here with these filters."}
          </p>
        ) : (
          <table className="adm-table adm-table-stack">
            <thead>
              <tr>
                <th>Prompt</th>
                {status ? null : <th>Status</th>}
                <th>{status === "uploaded" ? "Uploaded" : status ? "Saved" : "Date"}</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <Row key={p.id} p={p} posts={posts} showStatus={!status} />
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 ? <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href({ page: n })} /> : null}
      </div>
    </>
  );
}
