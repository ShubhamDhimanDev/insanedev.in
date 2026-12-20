"use client";

import { useState } from "react";
import { savePostAction } from "../../actions";
import { AdminForm, Check, CountedField, SelectField, SubmitButton, TextArea, TextField, useFormState } from "../../_components/ui";
import { Markdown } from "@/components/Markdown";
import { formatQa } from "@/lib/admin-format";
import type { Post } from "@/lib/posts-types";

function Editor({ initial }: { initial: string }) {
  const echoed = useFormState()?.values?.content;
  const [text, setText] = useState(echoed ?? initial);
  const [preview, setPreview] = useState(false);
  return (
    <div className="adm-field">
      <div className="flex items-center justify-between">
        <label htmlFor="f-content" className="adm-label">
          Content (Markdown)
        </label>
        <span className="adm-actions">
          <button type="button" className="adm-tabbtn" aria-pressed={!preview} onClick={() => setPreview(false)}>
            Write
          </button>
          <button type="button" className="adm-tabbtn" aria-pressed={preview} onClick={() => setPreview(true)}>
            Preview
          </button>
        </span>
      </div>
      {/* Always rendered so the text is submitted even while previewing. */}
      <textarea
        id="f-content"
        name="content"
        rows={24}
        className="field adm-input adm-mono"
        hidden={preview}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"Answer the question in the first paragraph.\n\n## A sub-heading\n\nText with **bold**, *italic*, [links](https://example.com) and lists:\n\n- one\n- two"}
      />
      {preview ? (
        <div className="adm-card">
          <Markdown source={text || "*Nothing to preview yet.*"} />
        </div>
      ) : null}
      <p className="adm-hint">
        ## Heading · **bold** · *italic* · [text](url) · ![alt](https://…/image.png) · - list · 1. numbered · &gt; quote · ``` code ```. Raw HTML is shown as text.
      </p>
    </div>
  );
}

type LibraryImage = { url: string; alt: string; note: string; filename: string };

/** Fills the cover fields from the image library. The inputs are plain uncontrolled fields, so set them through the DOM. */
function CoverPicker({ media }: { media: LibraryImage[] }) {
  if (!media.length) return <p className="adm-hint">No images in the library yet. Upload some on the Images page, then pick one here.</p>;
  return (
    <div className="adm-field">
      <label htmlFor="f-cover-pick" className="adm-label">
        Choose from your image library
      </label>
      <select
        id="f-cover-pick"
        className="field adm-input"
        defaultValue=""
        onChange={(e) => {
          const m = media.find((x) => x.url === e.target.value);
          if (!m) return;
          const set = (name: string, v: string) => {
            const el = document.getElementById(`f-${name}`) as HTMLInputElement | null;
            if (el) el.value = v;
          };
          set("coverImage", m.url);
          if (m.alt) set("coverAlt", m.alt);
        }}
      >
        <option value="">Pick an image…</option>
        {media.map((m) => (
          <option key={m.url} value={m.url}>
            {m.filename}
            {m.note ? ` — ${m.note.slice(0, 60)}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

export function PostForm({ post, media = [] }: { post?: Post; media?: LibraryImage[] }) {
  return (
    <AdminForm action={savePostAction} className="adm-stack">
      {post ? <input type="hidden" name="id" value={post.id} /> : null}

      <div className="adm-card adm-form">
        <TextField name="title" label="Title" defaultValue={post?.title} required maxLength={120} />
        <TextField
          name="slug"
          label="URL slug"
          defaultValue={post?.slug}
          placeholder="leave empty to create it from the title"
          hint={post?.status === "published" ? "Changing the slug of a published post breaks links that already point to it." : "Lowercase letters, numbers and hyphens."}
        />
        <TextArea name="excerpt" label="Excerpt" rows={3} defaultValue={post?.excerpt} hint="One or two sentences. Shown in the blog list and used as the meta description if you do not write one below." />
        <Editor initial={post?.content ?? ""} />
      </div>

      <div className="adm-card adm-form">
        <h2>For answer engines (AEO)</h2>
        <TextArea
          name="takeaways"
          label="Key takeaways"
          rows={4}
          defaultValue={post?.takeaways.join("\n")}
          hint="One short, self-contained sentence per line (up to 8). Shown at the top of the post. AI assistants like to quote these."
        />
        <TextArea
          name="faq"
          label="FAQ"
          rows={8}
          defaultValue={post ? formatQa(post.faq) : ""}
          hint={
            <>
              Format: <code>Q: question</code> then <code>A: answer</code>, a blank line between pairs. Becomes FAQ structured data.
            </>
          }
        />
      </div>

      <div className="adm-card adm-form">
        <h2>Search and sharing (SEO)</h2>
        <CountedField name="seoTitle" label="Meta title" defaultValue={post?.seoTitle} ideal={[30, 60]} max={120} hint="Empty = the post title." />
        <CountedField name="seoDescription" label="Meta description" defaultValue={post?.seoDescription} ideal={[70, 160]} max={320} multiline hint="Empty = the excerpt." />
        <CoverPicker media={media} />
        <div className="adm-two">
          <TextField name="coverImage" label="Cover image URL" defaultValue={post?.coverImage} placeholder="https://… or /media/…" />
          <TextField name="coverAlt" label="Cover image alt text" defaultValue={post?.coverAlt} />
          <TextField name="ogImage" label="Share image URL (optional)" defaultValue={post?.ogImage} hint="Empty = the cover image, then the site default." />
          <TextField name="canonical" label="Canonical URL (optional)" defaultValue={post?.canonical} hint="Only if this post was first published elsewhere." />
        </div>
        <TextField name="tags" label="Tags" defaultValue={post?.tags.join(", ")} placeholder="saas, next-js, seo" hint="Comma separated, up to 8." />
        <Check name="noindex" label="Hide from search engines (noindex)" defaultChecked={post?.noindex} />
      </div>

      <div className="adm-card adm-form">
        <h2>Publishing</h2>
        <div className="adm-two">
          <SelectField
            name="status"
            label="Status"
            defaultValue={post?.status ?? "draft"}
            options={[
              { value: "draft", label: "Draft (not on the site)" },
              { value: "scheduled", label: "Scheduled (goes live on the date below)" },
              { value: "published", label: "Published (live)" },
            ]}
          />
          <TextField
            name="publishedAt"
            label="Publish date (optional)"
            type="date"
            defaultValue={post?.publishedAt?.slice(0, 10) ?? ""}
            hint="Published: empty = today, never in the future. Scheduled: required, goes live at 09:00 UTC that day (needs the hourly cron job, see docs/21)."
          />
        </div>
        <div className="adm-actions">
          <SubmitButton className="btn btn-primary">Save</SubmitButton>
        </div>
      </div>
    </AdminForm>
  );
}
