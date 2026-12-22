import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/Comments";
import { PostArticle } from "@/components/PostArticle";
import { Container } from "@/components/Section";
import { getPublishedPost, getPublishedPosts, getSettings } from "@/lib/content";
import { shareImages } from "@/lib/seo";
import { SITE } from "@/lib/site";

// Known posts are built ahead of time; a post published later renders on its first visit.
// (Cache Components needs at least one sample, so an empty blog uses a placeholder that 404s.)
export async function generateStaticParams() {
  const posts = await getPublishedPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "not-published-yet" }];
}

// The page needs its slug before it can render anything, so it may block. Without this, the
// first visit after any settings save fails with a 500: Next.js re-renders the route's shell
// with no slug, finds it empty, and treats that as an error.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [post, { seo }] = await Promise.all([getPublishedPost(slug), getSettings()]);
  if (!post) return { title: "Post not found", robots: { index: false } };
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || undefined;
  const own = post.ogImage || post.coverImage;
  const images = shareImages(seo, own ? { url: own, alt: post.coverAlt || post.title } : undefined);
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
      images,
    },
    twitter: { card: "summary_large_image", images },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const [post, settings] = await Promise.all([getPublishedPost(slug), getSettings()]);
  if (!post) notFound();

  const url = `${SITE.url}/blog/${post.slug}`;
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
    <Container className="pb-24 sm:pb-32">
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
      <PostArticle
        post={post}
        sidebar={
          <aside className="rounded-2xl border border-line bg-surface p-6">
            <p className="text-xl font-bold tracking-tight">Have a project like this?</p>
            <p className="mt-2 text-text-2">Tell me the problem. I reply within one business day, no commitment.</p>
            <p className="mt-5 flex flex-col gap-3">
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
        }
      >
        <Comments post={post} />
      </PostArticle>
    </Container>
  );
}
