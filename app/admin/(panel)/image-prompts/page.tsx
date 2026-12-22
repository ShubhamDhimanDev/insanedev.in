import Link from "next/link";
import { createImagePromptAction, deleteImagePromptAction, setImagePromptStatusAction, updateImagePromptAction } from "../../actions";
import { PromptUpload } from "./PromptUpload";
import { Badge, PageHead, Pager, when } from "../../_components/bits";
import { AdminForm, Confirm, SelectField, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { CopyButton } from "@/components/CopyButton";
import { IMAGE_PROMPT_STATUSES, IMAGE_USES, imageUseOf, promptToCopy, sizeLabel, type ImagePrompt, type OpenStatus } from "@/lib/image-prompt-types";
import { requireAdmin } from "@/lib/server/auth";
import { imagePromptCounts, listImagePrompts } from "@/lib/server/image-prompts";
import { listPosts } from "@/lib/server/posts";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 15;

const EXAMPLES = [
  "Check which blog posts have no cover image and save an image prompt for each one.",
  "Write an image prompt for the site's share image and save it as a draft.",
  "Use the newly uploaded images from Image prompts as the covers of their blog posts.",
];

type PostOption = { value: string; label: string };

function StatusButton({ id, status, children }: { id: string; status: OpenStatus; children: string }) {
  return (
    <form action={setImagePromptStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className="btn btn-outline btn-sm">{children}</button>
    </form>
  );
}

function Prompt({ p, posts }: { p: ImagePrompt; posts: PostOption[] }) {
  return (
    <div className="adm-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Badge kind={p.status === "draft" ? undefined : p.status}>{p.status}</Badge>
        <Badge>{imageUseOf(p.use).label}</Badge>
        <b className="min-w-0 break-words">{p.title}</b>
      </div>
      <p className="mt-1 text-sm text-muted">
        {sizeLabel(p.size)} · {p.uploadedAt ? <>uploaded {when(p.uploadedAt)} UTC</> : <>saved {when(p.createdAt)} UTC</>}
        {p.post ? (
          <>
            {" "}
            · for{" "}
            <Link className="link" href={`/admin/posts/${p.post.id}`}>
              {p.post.title}
            </Link>
          </>
        ) : null}
      </p>

      {p.image ? (
        <a href={p.image.url} target="_blank" rel="noopener" className="mt-3 block max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${p.image.url}?size=thumb`} alt={p.alt || p.title} className="w-full rounded-lg" loading="lazy" />
        </a>
      ) : null}
      <p className="adm-pre adm-social-text mt-3">{p.prompt}</p>
      {p.alt ? <p className="mt-2 text-sm text-muted">Alt text: {p.alt}</p> : null}
      {p.note ? <p className="mt-1 text-sm text-muted">What it shows (for Claude): {p.note}</p> : null}

      <div className="adm-actions mt-4">
        <CopyButton text={promptToCopy(p)} label="Copy prompt" className="btn btn-primary btn-sm adm-copy" />
        {p.image ? (
          <>
            <CopyButton text={p.image.url} label="Copy image URL" className="btn btn-outline btn-sm adm-copy" />
            <StatusButton id={p.id} status="queue">
              Back to queue
            </StatusButton>
          </>
        ) : (
          <>
            <PromptUpload promptId={p.id} title={p.title} />
            {p.status === "draft" ? (
              <StatusButton id={p.id} status="queue">
                Move to queue
              </StatusButton>
            ) : (
              <StatusButton id={p.id} status="draft">
                Back to draft
              </StatusButton>
            )}
          </>
        )}
        <details className="adm-confirm">
          <summary className="btn btn-outline btn-sm">Edit</summary>
          <div className="adm-confirm-body" style={{ borderColor: "var(--line)" }}>
            <AdminForm action={updateImagePromptAction}>
              <input type="hidden" name="id" value={p.id} />
              <Fields p={p} posts={posts} />
              <div>
                <SubmitButton>Save changes</SubmitButton>
              </div>
            </AdminForm>
          </div>
        </details>
        <Confirm label="Delete…">
          <p>Deletes this prompt for good.{p.image ? " The image stays in your library." : ""}</p>
          <form action={deleteImagePromptAction}>
            <input type="hidden" name="id" value={p.id} />
            <button className="btn btn-sm adm-btn-danger">Yes, delete</button>
          </form>
        </Confirm>
      </div>
    </div>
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
      <TextField name="size" label="Size in pixels" defaultValue={p?.size ?? ""} placeholder="1600x900" hint={p ? undefined : "Empty = the usual size for that use. Added to the prompt when you copy it."} />
      <TextField name="alt" label="Alt text (optional)" defaultValue={p?.alt ?? ""} maxLength={200} hint="Saved on the image when you upload it." />
      <TextArea name="note" label="What it shows, for Claude (optional)" rows={2} defaultValue={p?.note ?? ""} maxLength={400} hint="Helps Claude pick the right image later. Saved on the image when you upload it." />
    </>
  );
}

export default async function ImagePromptsPage({ searchParams }: PageProps<"/admin/image-prompts">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = IMAGE_PROMPT_STATUSES.find((s) => s === sp.status);
  const use = IMAGE_USES.find((u) => u.id === sp.use)?.id;
  const askedPage = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = askedPage >= 1 ? askedPage : 1;
  const [counts, { rows, total }, allPosts] = await Promise.all([imagePromptCounts(), listImagePrompts({ status, use, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }), listPosts()]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const posts = allPosts.map((p) => ({ value: p.id, label: p.status === "published" ? p.title : `${p.title} (${p.status})` }));

  const href = (o: { status?: string | null; use?: string | null; page?: number }) => {
    const q = new URLSearchParams();
    const s = o.status === undefined ? status : o.status;
    const u = o.use === undefined ? use : o.use;
    if (s) q.set("status", s);
    if (u) q.set("use", u);
    if (o.page && o.page > 1) q.set("page", String(o.page));
    return `/admin/image-prompts${q.size ? `?${q}` : ""}`;
  };
  const tab = (key: "queue" | "draft" | "uploaded" | "all", label: string) => {
    const s = key === "all" ? null : key;
    return (
      <Link key={key} href={href({ status: s })} aria-current={(status ?? null) === s ? "page" : undefined}>
        {label} <span className="opacity-70">{counts[key]}</span>
      </Link>
    );
  };

  return (
    <>
      <PageHead title="Image prompts">Images the site needs. Copy a prompt, make the image in your image tool, then upload it here. It goes into your image library, ready to use in a blog post or as a share image.</PageHead>

      <div className="adm-cols">
        <div className="adm-col">
          <nav className="adm-tabs" aria-label="Filter by status">
            {tab("all", "All")}
            {tab("queue", "Queue")}
            {tab("draft", "Draft")}
            {tab("uploaded", "Uploaded")}
          </nav>
          <nav className="adm-tabs" aria-label="Filter by use">
            <Link href={href({ use: null })} aria-current={!use ? "page" : undefined}>
              Any use
            </Link>
            {IMAGE_USES.map((u) => (
              <Link key={u.id} href={href({ use: u.id })} aria-current={use === u.id ? "page" : undefined}>
                {u.label}
              </Link>
            ))}
          </nav>

          {rows.length === 0 ? (
            <div className="adm-card">
              <p className="text-muted">{counts.all === 0 ? "No prompts yet. Ask Claude to write some, or add one yourself." : "Nothing here with these filters."}</p>
            </div>
          ) : (
            rows.map((p) => <Prompt key={p.id} p={p} posts={posts} />)
          )}
          {pages > 1 ? (
            <div className="adm-card">
              <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href({ page: n })} />
            </div>
          ) : null}
        </div>

        <div className="adm-col">
          <div className="adm-card">
            <h2>What the statuses mean</h2>
            <ul className="flex flex-col gap-3 text-sm text-text-2">
              <li className="flex items-center gap-3">
                <Badge>draft</Badge> The prompt still needs work.
              </li>
              <li className="flex items-center gap-3">
                <Badge kind="queue">queue</Badge> Ready for you to make the image.
              </li>
              <li className="flex items-center gap-3">
                <Badge kind="uploaded">uploaded</Badge> The image is in your library.
              </li>
            </ul>
          </div>

          <div className="adm-card">
            <h2>Write one yourself</h2>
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
          </div>

          <div className="adm-card">
            <h2>Ask Claude</h2>
            <p className="adm-hint">Claude writes the prompts and saves them here. You can also attach a finished image in the chat and ask Claude to upload it. Copy a request:</p>
            <div className="mt-3 flex flex-col gap-3">
              {EXAMPLES.map((t) => (
                <div key={t} className="adm-copyrow">
                  <p className="min-w-0 text-sm text-text-2">{t}</p>
                  <CopyButton text={t} label="Copy" className="btn btn-outline btn-sm adm-copy shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
