import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePostAction, setPostStatusAction } from "../../../actions";
import { Badge, PageHead } from "../../../_components/bits";
import { Confirm } from "../../../_components/ui";
import { PostForm } from "../PostForm";
import { requireAdmin } from "@/lib/server/auth";
import { listMedia } from "@/lib/server/media";
import { commentCounts } from "@/lib/server/comments";
import { readPost } from "@/lib/server/posts";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function EditPost({ params, searchParams }: PageProps<"/admin/posts/[id]">) {
  await requireAdmin();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const post = await readPost({ id });
  if (!post) notFound();
  const media = (await listMedia()).map(({ url, alt, note, filename }) => ({ url, alt, note, filename }));
  const published = post.status === "published";
  const comments = await commentCounts(post.id);
  return (
    <>
      <PageHead
        title={post.title}
        actions={
          <>
            <Badge kind={post.status}>{post.status}</Badge>
            {comments.all ? (
              <Link href={`/admin/comments?post=${post.id}&status=${comments.pending ? "pending" : "all"}`} className="btn btn-outline btn-sm">
                Comments ({comments.all}
                {comments.pending ? `, ${comments.pending} waiting` : ""})
              </Link>
            ) : null}
            <Link href={`/admin/preview/${post.id}`} target="_blank" className="btn btn-outline btn-sm">
              Preview ↗
            </Link>
            {published ? (
              <Link href={`/blog/${post.slug}`} target="_blank" className="btn btn-outline btn-sm">
                View live ↗
              </Link>
            ) : null}
            <form action={setPostStatusAction}>
              <input type="hidden" name="id" value={post.id} />
              <input type="hidden" name="status" value={published ? "draft" : "published"} />
              <button className="btn btn-outline btn-sm">{published ? "Unpublish" : post.status === "scheduled" ? "Publish now instead" : "Publish now"}</button>
            </form>
          </>
        }
      >
        {sp.created ? "Created. " : ""}Last saved {new Date(post.updatedAt).toISOString().slice(0, 16).replace("T", " ")} UTC.
      </PageHead>
      <PostForm post={post} media={media} />
      <div className="mt-8">
        <Confirm label="Delete post…">
          <p>This permanently deletes “{post.title}”. It cannot be undone.</p>
          <form action={deletePostAction}>
            <input type="hidden" name="id" value={post.id} />
            <button className="btn btn-sm" style={{ background: "var(--error)", color: "#111214" }}>
              Yes, delete it
            </button>
          </form>
        </Confirm>
      </div>
    </>
  );
}
