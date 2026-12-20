import { Markdown, markdownHeadings } from "@/components/Markdown";
import { formatDate } from "@/lib/format";
import { readingMinutes, type Post } from "@/lib/posts-types";
import { SITE } from "@/lib/site";

/** The post itself (title, cover, takeaways, contents, text, FAQ, tags). Shared by the public page and the admin draft preview. */
export function PostArticle({ post }: { post: Post }) {
  const toc = markdownHeadings(post.content).filter((h) => h.level === 2);
  return (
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
  );
}
