import Link from "next/link";
import { Badge, day, PageHead } from "../../_components/bits";
import { requireAdmin } from "@/lib/server/auth";
import { listPosts } from "@/lib/server/posts";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function Posts({ searchParams }: PageProps<"/admin/posts">) {
  await requireAdmin();
  const sp = await searchParams;
  const status = sp.status === "draft" || sp.status === "scheduled" || sp.status === "published" ? sp.status : undefined;
  const all = await listPosts();
  const posts = status ? all.filter((p) => p.status === status) : all;
  const count = (s: string) => all.filter((p) => p.status === s).length;
  const tab = (href: string, label: string, n: number, active: boolean) => (
    <Link href={href} aria-current={active ? "page" : undefined}>
      {label} <span className="opacity-70">{n}</span>
    </Link>
  );
  return (
    <>
      <PageHead
        title="Blog posts"
        actions={
          <Link href="/admin/posts/new" className="btn btn-primary btn-sm">
            New post
          </Link>
        }
      >
        Write in Markdown. Published posts appear at /blog, in the sitemap, the RSS feed and llms.txt.
      </PageHead>
      <nav className="adm-tabs" aria-label="Filter">
        {tab("/admin/posts", "All", all.length, !status)}
        {tab("/admin/posts?status=published", "Published", count("published"), status === "published")}
        {tab("/admin/posts?status=scheduled", "Scheduled", count("scheduled"), status === "scheduled")}
        {tab("/admin/posts?status=draft", "Drafts", count("draft"), status === "draft")}
      </nav>
      <div className="adm-card adm-list adm-scroll">
        {posts.length === 0 ? (
          <p className="text-muted">Nothing here yet.</p>
        ) : (
          <table className="adm-table adm-table-stack">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Words</th>
                <th>Updated</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link className="link" href={`/admin/posts/${p.id}`}>
                      {p.title}
                    </Link>
                    <br />
                    <small className="adm-mono text-muted">/blog/{p.slug}</small>
                  </td>
                  <td data-label="Status">
                    <Badge kind={p.status}>{p.status}</Badge>
                  </td>
                  <td data-label="Words">{p.words}</td>
                  <td data-label="Updated" className="text-muted">{day(p.updatedAt)}</td>
                  <td className="adm-row-end">
                    <div className="adm-row-actions">
                      {p.status === "published" ? (
                        <a className="adm-row-btn" href={`/blog/${p.slug}`} target="_blank" rel="noopener">
                          View live ↗
                        </a>
                      ) : (
                        <Link className="adm-row-btn" href={`/admin/preview/${p.id}`} target="_blank">
                          Preview
                        </Link>
                      )}
                      <Link className="adm-row-btn" href={`/admin/posts/${p.id}`}>
                        Edit
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
