import Link from "next/link";
import { deleteCommentAction, replyCommentAction, saveCommentSettingsAction, setCommentStatusAction } from "../../actions";
import { Badge, PageHead, Pager, when } from "../../_components/bits";
import { AdminForm, Confirm, SelectField, SubmitButton, TextArea } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { commentCounts, listComments, type CommentRow } from "@/lib/server/comments";
import { readPost } from "@/lib/server/posts";
import { readSettings } from "@/lib/server/settings";
import { COMMENT_STATUSES, type CommentStatus } from "@/lib/comments-types";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 20;
const snippet = (s: string) => (s.length > 110 ? `${s.slice(0, 110)}…` : s);

function Mod({ id, status, label, danger }: { id: string; status: CommentStatus; label: string; danger?: boolean }) {
  return (
    <form action={setCommentStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={`btn btn-sm ${danger ? "btn-outline" : "btn-primary"}`}>{label}</button>
    </form>
  );
}

function Card({ c }: { c: CommentRow }) {
  return (
    <div className="adm-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <b>{c.name}</b>
        {c.isAdmin ? <Badge kind="published">you</Badge> : <Badge kind={c.status === "approved" ? "published" : c.status === "spam" ? "spam" : "draft"}>{c.status}</Badge>}
        {c.email ? (
          <a className="link text-sm" href={`mailto:${c.email}`}>
            {c.email}
          </a>
        ) : null}
        <span className="text-sm text-muted">{when(c.createdAt)} UTC</span>
      </div>
      <p className="mt-1 text-sm text-muted">
        {c.parentName ? <>Reply to {c.parentName} on </> : <>On </>}
        <Link className="link" href={`/admin/comments?post=${c.postId}`}>
          {c.postTitle}
        </Link>
        {c.status === "approved" ? (
          <>
            {" · "}
            <a className="link" href={`/blog/${c.postSlug}#comment-${c.id}`} target="_blank" rel="noopener">
              view on site ↗
            </a>
          </>
        ) : null}
      </p>
      {c.parentBody ? <p className="adm-note mt-2 text-sm text-muted">“{snippet(c.parentBody)}”</p> : null}
      <p className="adm-pre mt-3">{c.body}</p>
      <div className="adm-actions mt-4">
        {c.status !== "approved" ? <Mod id={c.id} status="approved" label={c.status === "spam" ? "Not spam, publish" : "Approve"} /> : <Mod id={c.id} status="pending" label="Unpublish" danger />}
        {c.status !== "spam" ? <Mod id={c.id} status="spam" label="Spam" danger /> : null}
        <details className="adm-confirm">
          <summary className="btn btn-outline btn-sm">Reply</summary>
          <div className="adm-confirm-body" style={{ borderColor: "var(--line)" }}>
            <AdminForm action={replyCommentAction}>
              <input type="hidden" name="id" value={c.id} />
              <TextArea name="body" label="Your reply (published at once)" rows={4} required />
              <div>
                <SubmitButton pending="Posting…">Post reply</SubmitButton>
              </div>
            </AdminForm>
          </div>
        </details>
        <Confirm label="Delete…">
          <p>Deletes this comment{c.parentId ? "" : " and all replies to it"} for good.</p>
          <form action={deleteCommentAction}>
            <input type="hidden" name="id" value={c.id} />
            <button className="btn btn-sm adm-btn-danger">Yes, delete</button>
          </form>
        </Confirm>
      </div>
    </div>
  );
}

export default async function CommentsPage({ searchParams }: PageProps<"/admin/comments">) {
  await requireAdmin();
  const sp = await searchParams;
  const postId = typeof sp.post === "string" && sp.post ? sp.post : undefined;
  const [counts, settings, post] = await Promise.all([commentCounts(postId), readSettings(), postId ? readPost({ id: postId }) : Promise.resolve(null)]);

  const asked = typeof sp.status === "string" ? sp.status : undefined;
  const status: CommentStatus | undefined = asked === "all" ? undefined : COMMENT_STATUSES.find((s) => s === asked) ?? (counts.pending > 0 ? "pending" : undefined);
  const askedPage = Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10);
  const page = Number.isFinite(askedPage) && askedPage >= 1 ? askedPage : 1;
  const { rows, total } = await listComments({ status, postId, limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const href = (o: { status?: string; page?: number }) => {
    const q = new URLSearchParams();
    q.set("status", o.status ?? status ?? "all");
    if (postId) q.set("post", postId);
    if (o.page && o.page > 1) q.set("page", String(o.page));
    return `/admin/comments?${q}`;
  };
  const tab = (key: string, label: string, n: number, active: boolean) => (
    <Link key={key} href={href({ status: key })} aria-current={active ? "page" : undefined}>
      {label} <span className="opacity-70">{n}</span>
    </Link>
  );

  return (
    <>
      <PageHead title="Comments">Readers can comment on blog posts and reply to each other. Turn comments off for a single post in its editor.</PageHead>

      <div className="adm-cols">
        <div className="adm-col">
          <nav className="adm-tabs" aria-label="Filter by status">
            {tab("pending", "Waiting", counts.pending, status === "pending")}
            {tab("approved", "Published", counts.approved, status === "approved")}
            {tab("spam", "Spam", counts.spam, status === "spam")}
            {tab("all", "All", counts.all, !status)}
          </nav>
          {postId ? (
            <p className="adm-msg adm-msg-ok" style={{ borderColor: "var(--line)", color: "var(--text-2)" }}>
              Only comments on <b>{post?.title ?? "this post"}</b>.{" "}
              <Link className="link" href={`/admin/comments?status=${status ?? "all"}`}>
                Show all posts
              </Link>
            </p>
          ) : null}

          {rows.length === 0 ? (
            <div className="adm-card">
              <p className="text-muted">{status === "pending" ? "Nothing is waiting for approval." : "No comments here yet."}</p>
            </div>
          ) : (
            rows.map((c) => <Card key={c.id} c={c} />)
          )}
          {pages > 1 ? (
            <div className="adm-card">
              <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href({ page: n })} />
            </div>
          ) : rows.length ? (
            <p className="adm-hint">{total} comment{total === 1 ? "" : "s"}</p>
          ) : null}
        </div>

        <div className="adm-col">
          <div className="adm-card">
            <h2>Moderation</h2>
            <AdminForm action={saveCommentSettingsAction}>
              <SelectField
                name="moderation"
                label="New comments"
                defaultValue={settings.comments.moderation}
                options={[
                  { value: "hold", label: "Wait for my approval (recommended)" },
                  { value: "auto", label: "Publish at once" },
                ]}
                hint="Even when publishing at once, a comment containing a link waits for you. Repeats, bots and floods are filtered either way. You get an email for each new comment if email is set up."
              />
              <div>
                <SubmitButton>Save</SubmitButton>
              </div>
            </AdminForm>
          </div>
          <div className="adm-card">
            <h2>How it works</h2>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-text-2">
              <li>No accounts: visitors give a name (and optionally an email that is never shown).</li>
              <li>Replies go one level deep. Answering a reply joins the same thread.</li>
              <li>Your replies are published at once and marked “Author”.</li>
              <li>Comments are plain text; nothing a visitor writes can run on the page.</li>
              <li>Deleting a comment also deletes its replies.</li>
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
