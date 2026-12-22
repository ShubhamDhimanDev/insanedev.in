import Link from "next/link";
import { deleteCommentAction, replyCommentAction, saveCommentSettingsAction, setCommentStatusAction } from "../../actions";
import { ActionButton, Popup } from "../../_components/Popup";
import { Badge, day, PageHead, Pager, when } from "../../_components/bits";
import { AdminForm, SelectField, SubmitButton, TextArea } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { commentCounts, listComments, type CommentRow } from "@/lib/server/comments";
import { readPost } from "@/lib/server/posts";
import { readSettings } from "@/lib/server/settings";
import { COMMENT_STATUSES, type CommentStatus } from "@/lib/comments-types";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const PER_PAGE = 20;
const snippet = (s: string) => (s.length > 110 ? `${s.slice(0, 110)}…` : s);

const statusBadge = (c: CommentRow) => (c.isAdmin ? <Badge kind="published">you</Badge> : <Badge kind={c.status === "approved" ? "published" : c.status === "spam" ? "spam" : "draft"}>{c.status}</Badge>);

/** Every action for one comment. In the row and again at the bottom of its popup. */
function Actions({ c }: { c: CommentRow }) {
  const mod = (status: CommentStatus, label: string, primary = false) => (
    <ActionButton action={setCommentStatusAction} fields={{ id: c.id, status }} className={`adm-row-btn ${primary ? "adm-row-btn-primary" : ""}`}>
      {label}
    </ActionButton>
  );
  return (
    <>
      {c.status === "approved" ? mod("pending", "Unpublish") : mod("approved", c.status === "spam" ? "Not spam, publish" : "Approve", true)}
      {c.status !== "spam" ? mod("spam", "Spam") : null}
      <Popup label="Reply" title={`Reply to ${c.name}`} ariaLabel={`Reply to ${c.name}`}>
        <p className="adm-pre adm-social-text">{c.body}</p>
        <AdminForm action={replyCommentAction}>
          <input type="hidden" name="id" value={c.id} />
          <TextArea name="body" label="Your reply (published at once)" rows={4} required />
          <div>
            <SubmitButton pending="Posting…">Post reply</SubmitButton>
          </div>
        </AdminForm>
      </Popup>
      <ActionButton action={deleteCommentAction} fields={{ id: c.id }} ask={`Delete this comment by ${c.name}${c.parentId ? "" : " and all replies to it"}? It goes to the Trash.`} className="adm-row-btn adm-row-btn-danger">
        Delete
      </ActionButton>
    </>
  );
}

function Details({ c }: { c: CommentRow }) {
  return (
    <>
      <dl className="adm-facts">
        <dt>Status</dt>
        <dd>{statusBadge(c)}</dd>
        {c.email ? (
          <>
            <dt>Email</dt>
            <dd>
              <a className="link" href={`mailto:${c.email}`}>
                {c.email}
              </a>
            </dd>
          </>
        ) : null}
        <dt>When</dt>
        <dd>{when(c.createdAt)} UTC</dd>
        <dt>Post</dt>
        <dd>
          {c.postTitle}
          {c.status === "approved" ? (
            <>
              {" · "}
              <a className="link" href={`/blog/${c.postSlug}#comment-${c.id}`} target="_blank" rel="noopener">
                view on site ↗
              </a>
            </>
          ) : null}
        </dd>
      </dl>
      {c.parentBody ? (
        <p className="adm-note text-sm text-muted">
          Reply to {c.parentName}: “{snippet(c.parentBody)}”
        </p>
      ) : null}
      <p className="adm-pre adm-social-text">{c.body}</p>
      <div className="adm-row-actions">
        <Actions c={c} />
      </div>
    </>
  );
}

function Row({ c, showStatus }: { c: CommentRow; showStatus: boolean }) {
  return (
    <tr>
      <td>
        <div className="adm-row-title">
          <div>
            <b>{c.name}</b>
            <small>
              {day(c.createdAt)} · {c.parentName ? `reply to ${c.parentName} on ` : "on "}
              <Link className="underline" href={`/admin/comments?post=${c.postId}`}>
                {c.postTitle}
              </Link>
            </small>
            <p className="adm-clamp mt-1 text-sm text-text-2">{c.body}</p>
          </div>
        </div>
      </td>
      {showStatus ? <td data-label="Status">{statusBadge(c)}</td> : null}
      <td className="adm-row-end">
        <div className="adm-row-actions">
          <Popup label="View" title={`Comment by ${c.name}`} ariaLabel={`View the comment by ${c.name}`}>
            <Details c={c} />
          </Popup>
          <Actions c={c} />
        </div>
      </td>
    </tr>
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
      <PageHead
        title="Comments"
        actions={
          <Popup label="Comment settings" title="Comment settings" className="btn btn-outline btn-sm">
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
            <h3 className="font-semibold">How it works</h3>
            <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-text-2">
              <li>No accounts: visitors give a name (and optionally an email that is never shown).</li>
              <li>Replies go one level deep. Answering a reply joins the same thread.</li>
              <li>Your replies are published at once and marked “Author”.</li>
              <li>Comments are plain text; nothing a visitor writes can run on the page.</li>
              <li>Deleting a comment also deletes its replies.</li>
            </ul>
          </Popup>
        }
      >
        Readers can comment on blog posts and reply to each other. Turn comments off for a single post in its editor.
      </PageHead>

      <nav className="adm-tabs" aria-label="Filter by status">
        {tab("pending", "Waiting", counts.pending, status === "pending")}
        {tab("approved", "Published", counts.approved, status === "approved")}
        {tab("spam", "Spam", counts.spam, status === "spam")}
        {tab("all", "All", counts.all, !status)}
      </nav>
      {postId ? (
        <p className="adm-msg adm-msg-ok mb-4" style={{ borderColor: "var(--line)", color: "var(--text-2)" }}>
          Only comments on <b>{post?.title ?? "this post"}</b>.{" "}
          <Link className="link" href={`/admin/comments?status=${status ?? "all"}`}>
            Show all posts
          </Link>
        </p>
      ) : null}

      <div className="adm-card adm-list">
        {rows.length === 0 ? (
          <p className="text-muted">{status === "pending" ? "Nothing is waiting for approval." : "No comments here yet."}</p>
        ) : (
          <table className="adm-table adm-table-stack">
            <thead>
              <tr>
                <th>Comment</th>
                {status ? null : <th>Status</th>}
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <Row key={c.id} c={c} showStatus={!status} />
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 ? <Pager page={page} pages={pages} total={total} perPage={PER_PAGE} href={(n) => href({ page: n })} /> : null}
      </div>
    </>
  );
}
