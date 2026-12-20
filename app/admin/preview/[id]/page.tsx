import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, when } from "../../_components/bits";
import { PostArticle } from "@/components/PostArticle";
import { Container } from "@/components/Section";
import { requireAdmin } from "@/lib/server/auth";
import { readPost } from "@/lib/server/posts";
import { SITE } from "@/lib/site";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

const STATUS_NOTE = {
  draft: "Draft. Not on the site; only you can see this page.",
  scheduled: "Scheduled. Goes live by itself on the date shown below. Only you can see this page until then.",
  published: "Published. This is what visitors see (the live page may take a moment to update after a save).",
} as const;

/** What a post looks like on the public site, for any status. Behind the admin login and noindex. */
export default async function PreviewPost({ params }: PageProps<"/admin/preview/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const post = await readPost({ id });
  if (!post) notFound();

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const url = post.canonical || `${SITE.url}/blog/${post.slug}`;
  return (
    <div className="adm-preview">
      <div className="adm-preview-bar" role="region" aria-label="Preview">
        <div className="adm-preview-info">
          <Badge kind={post.status}>{post.status}</Badge>
          <p>
            <b>Preview.</b> {STATUS_NOTE[post.status]}
            {post.status === "scheduled" && post.publishedAt ? <> Goes live {when(post.publishedAt)} UTC.</> : null}
          </p>
        </div>
        <div className="adm-actions">
          <Link href={`/admin/posts/${post.id}`} className="btn btn-primary btn-sm">
            ← Back to editor
          </Link>
          {post.status === "published" ? (
            <Link href={`/blog/${post.slug}`} target="_blank" className="btn btn-outline btn-sm">
              View live ↗
            </Link>
          ) : null}
        </div>
      </div>

      <Container className="py-12 sm:py-16">
        <PostArticle post={post} />

        <aside className="mt-16 max-w-3xl rounded-2xl border border-line bg-surface p-6" aria-label="Search and sharing">
          <p className="eyebrow">How it looks in search results</p>
          <div className="adm-serp mt-3">
            <p className="adm-serp-url">{url}</p>
            <p className="adm-serp-title">{title}</p>
            <p className="adm-serp-desc">{description || "No meta description or excerpt. Search engines will pick a snippet themselves."}</p>
          </div>
          <p className="mt-3 text-sm text-muted">
            {post.noindex ? "Hidden from search engines (noindex). " : ""}
            Last saved {when(post.updatedAt)} UTC. Preview shows the saved version: save your edits first.
          </p>
        </aside>
      </Container>
    </div>
  );
}
