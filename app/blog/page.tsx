import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Section";
import { getPublishedPosts } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on building SaaS products, fast business websites and useful AI features, from a freelance full-stack developer.",
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
};

export default async function BlogIndex() {
  const posts = await getPublishedPosts();
  return (
    <Container className="flex flex-col gap-12 pb-24 sm:pb-36">
      <header className="flex flex-col gap-5">
        <p className="eyebrow">Blog</p>
        <h1 className="h-section max-w-4xl">Notes from the build</h1>
        <p className="max-w-2xl text-text-2">
          Practical write-ups on shipping SaaS, websites and AI features, by {SITE.name}.
        </p>
      </header>
      <div>
        {posts.length === 0 ? (
          <p className="text-text-2">
            The first posts are on the way. In the meantime,{" "}
            <Link href="/#contact" className="link">
              tell me about your project
            </Link>
            .
          </p>
        ) : (
          posts.map((p) => (
            <article key={p.id} className="post-card">
              <p className="text-base text-muted">
                {p.publishedAt ? <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time> : null} · {p.readingMinutes} min read
              </p>
              <div className="flex flex-col gap-3">
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  <Link href={`/blog/${p.slug}`} className="after:absolute after:inset-0 relative">
                    {p.title}
                  </Link>
                </h2>
                {p.excerpt ? <p className="max-w-3xl text-lg text-text-2">{p.excerpt}</p> : null}
                {p.tags.length ? (
                  <p className="flex flex-wrap gap-2">
                    {p.tags.map((t) => (
                      <span key={t} className="tag-pill">
                        {t}
                      </span>
                    ))}
                  </p>
                ) : null}
              </div>
            </article>
          ))
        )}
      </div>
    </Container>
  );
}
