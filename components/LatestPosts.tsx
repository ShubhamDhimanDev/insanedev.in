import Link from "next/link";
import { getPublishedPosts } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { Section } from "./Section";

/** The three newest posts on the home page. Renders nothing until the first post is published. */
export async function LatestPosts() {
  const posts = (await getPublishedPosts()).slice(0, 3);
  if (posts.length === 0) return null;
  return (
    <Section id="blog" eyebrow="Blog" heading="Notes from the build">
      <div className="max-w-4xl">
        {posts.map((p) => (
          <article key={p.id} className="relative border-b border-line py-6 first:border-t-2 first:border-t-ink">
            <p className="text-base text-muted">
              {p.publishedAt ? <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time> : null} · {p.readingMinutes} min read
            </p>
            <h3 className="mt-2 text-xl font-semibold sm:text-2xl">
              <Link href={`/blog/${p.slug}`} className="after:absolute after:inset-0 hover:text-accent-text">
                {p.title}
              </Link>
            </h3>
            {p.excerpt ? <p className="mt-2 max-w-3xl text-base text-text-2 sm:text-lg">{p.excerpt}</p> : null}
          </article>
        ))}
      </div>
      <p>
        <Link href="/blog" className="link text-lg font-semibold" data-track="cta_click" data-track-where="home_blog">
          All posts →
        </Link>
      </p>
    </Section>
  );
}
