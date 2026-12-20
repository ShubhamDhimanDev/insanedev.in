import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown, markdownHeadings } from "@/components/Markdown";
import { Container } from "@/components/Section";
import { getPublishedPost, getPublishedPosts, getSettings } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { readingMinutes } from "@/lib/posts-types";
import { SITE } from "@/lib/site";

// Known posts are built ahead of time; a post published later renders on its first visit.
// (Cache Components needs at least one sample, so an empty blog uses a placeholder that 404s.)
export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "not-published-yet" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Post not found", robots: { index: false } };
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || undefined;
  const image = post.ogImage || post.coverImage || undefined;
  return {
    title,
    description,
    alternates: { canonical: post.canonical || `/blog/${post.slug}` },
    robots: post.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      tags: post.tags,
      images: image ? [{ url: image, alt: post.coverAlt || post.title }] : undefined,
    },
    twitter: { card: "summary_large_image", images: image ? [image] : undefined },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const [post, settings] = await Promise.all([getPublishedPost(slug), getSettings()]);
  if (!post) notFound();

  const url = `${SITE.url}/blog/${post.slug}`;
  const toc = markdownHeadings(post.content).filter((h) => h.level === 2);
  const image = post.ogImage || post.coverImage;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#post`,
        mainEntityOfPage: url,
        headline: post.title,
        description: post.seoDescription || post.excerpt || undefined,
        image: image ? [image.startsWith("/") ? SITE.url + image : image] : undefined,
        datePublished: post.publishedAt ?? undefined,
        dateModified: post.updatedAt,
        keywords: post.tags.join(", ") || undefined,
        wordCount: post.content.split(/\s+/).filter(Boolean).length,
        author: { "@id": `${SITE.url}/#person` },
        publisher: { "@id": `${SITE.url}/#person` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE.url}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
      ...(post.faq.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: post.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]
        : []),
    ],
  };

  return (
    <Container className="py-12 sm:py-20">
      <script
        type="application/ld+json"
        // "<" is escaped so the payload can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, "\\u003c") }}
      />
      <p className="text-sm">
        <Link href="/blog" className="link">
          ← All posts
        </Link>
      </p>
      <article className="mt-8">
        <header className="max-w-3xl">
          <h1 className="h-section">{post.title}</h1>
          <p className="mt-5 text-base text-muted">
            By {SITE.name}
            {post.publishedAt ? (
              <>
                {" · "}
                <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              </>
            ) : null}
            {" · "}
            {readingMinutes(post.content)} min read
          </p>
        </header>

        {post.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImage} alt={post.coverAlt} className="mt-10 w-full max-w-4xl rounded-2xl" />
        ) : null}

        {post.takeaways.length ? (
          <aside aria-label="Key takeaways" className="mt-10 max-w-3xl rounded-2xl border border-line bg-surface p-6">
            <p className="eyebrow">Key takeaways</p>
            <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-text-2">
              {post.takeaways.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </aside>
        ) : null}

        {toc.length >= 3 ? (
          <nav aria-label="On this page" className="mt-8 max-w-3xl text-base">
            <p className="eyebrow">On this page</p>
            <ol className="mt-3 flex list-decimal flex-col gap-1 pl-5 text-text-2">
              {toc.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="hover:text-text">
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div className="mt-10">
          <Markdown source={post.content} />
        </div>

        {post.faq.length ? (
          <section aria-labelledby="faq-h" className="mt-14 max-w-3xl">
            <h2 id="faq-h" className="text-2xl font-bold tracking-tight">
              Frequently asked questions
            </h2>
            <div className="mt-4">
              {post.faq.map((f) => (
                <details key={f.q} className="border-b border-line py-4">
                  <summary className="cursor-pointer font-semibold">{f.q}</summary>
                  <p className="mt-3 text-text-2">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {post.tags.length ? (
          <p className="mt-10 flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <span key={t} className="tag-pill">
                {t}
              </span>
            ))}
          </p>
        ) : null}
      </article>

      <aside className="mt-16 max-w-3xl rounded-2xl border border-line bg-surface p-8">
        <p className="text-xl font-bold tracking-tight">Have a project like this?</p>
        <p className="mt-2 text-text-2">Tell me the problem. I reply within one business day, no commitment.</p>
        <p className="mt-5 flex flex-wrap gap-3">
          <Link href="/#contact" className="btn btn-primary" data-track="cta_click" data-track-where="blog_post">
            Get a free project estimate
          </Link>
          {settings.booking.enabled && settings.booking.url ? (
            <a href={settings.booking.url} rel="noopener" className="btn btn-outline" data-track="booking_click" data-track-where="blog_post">
              {settings.booking.label} ↗
            </a>
          ) : null}
        </p>
      </aside>
    </Container>
  );
}
