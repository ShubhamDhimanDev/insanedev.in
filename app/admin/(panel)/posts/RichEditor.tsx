"use client";

import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useFormState } from "../../_components/ui";
import { Markdown } from "@/components/Markdown";
import { htmlToMarkdown, markdownToHtml } from "@/lib/editor-markdown";
import "@/app/blog/blog.css"; // the editor shows the post with the same typography as the public page

export type LibraryImage = { url: string; alt: string; note: string; filename: string };

/** Paths for 24x24 stroke icons (Lucide style). */
const ICONS: Record<string, string[]> = {
  bold: ["M6 4h8a4 4 0 0 1 0 8H6z", "M6 12h9a4 4 0 0 1 0 8H6z"],
  italic: ["M19 4h-9", "M14 20H5", "M15 4 9 20"],
  underline: ["M6 4v6a6 6 0 0 0 12 0V4", "M4 20h16"],
  strike: ["M16 4H9a3 3 0 0 0-2.83 4", "M14 12a4 4 0 0 1 0 8H6", "M4 12h16"],
  bullets: ["M8 6h13", "M8 12h13", "M8 18h13", "M3 6h.01", "M3 12h.01", "M3 18h.01"],
  numbers: ["M10 6h11", "M10 12h11", "M10 18h11", "M4 6h1v4", "M4 10h2", "M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"],
  quote: [
    "M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z",
    "M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z",
  ],
  code: ["m16 18 6-6-6-6", "m8 6-6 6 6 6"],
  codeblock: ["M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "m10 10-2 2 2 2", "m14 10 2 2-2 2"],
  link: ["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"],
  rule: ["M5 12h14"],
  undo: ["M3 7v6h6", "M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"],
  redo: ["M21 7v6h-6", "M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"],
  image: ["M16 5h6", "M19 2v6", "M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5", "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21", "M9 9m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0"],
};

const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONS[name].map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
);

function Btn({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className="adm-rte-btn"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keep the text selection in the editor when a button is pressed.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const SAFE_LINK = /^(https?:\/\/|mailto:|\/|#)\S*$/i;
const SAFE_IMAGE = /^(https:\/\/|\/(?!\/))\S*$/i;

function LinkBar({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [href, setHref] = useState(() => (editor.getAttributes("link").href as string | undefined) ?? "");
  const [error, setError] = useState("");

  function apply() {
    const url = href.trim();
    if (!SAFE_LINK.test(url)) return setError("Use a full https:// link, a /path, mailto: or #anchor.");
    const chain = editor.chain().focus();
    if (editor.state.selection.empty && !editor.isActive("link")) {
      chain.insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    } else {
      chain.extendMarkRange("link").setLink({ href: url }).run();
    }
    onClose();
  }

  return (
    <div className="adm-rte-bar">
      <input
        type="text"
        className="field adm-input"
        aria-label="Link address"
        placeholder="https://example.com or /blog/another-post"
        value={href}
        autoFocus
        onChange={(e) => {
          setHref(e.target.value);
          setError("");
        }}
        onKeyDown={(e) => {
          // Enter must not submit the whole post form.
          if (e.key === "Enter") {
            e.preventDefault();
            apply();
          }
          if (e.key === "Escape") onClose();
        }}
      />
      <button type="button" className="btn btn-primary btn-sm" onClick={apply}>
        Apply
      </button>
      {editor.isActive("link") ? (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            onClose();
          }}
        >
          Remove link
        </button>
      ) : null}
      <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
        Cancel
      </button>
      {error ? <p className="adm-fielderr" role="alert">{error}</p> : null}
    </div>
  );
}

function ImagePanel({ editor, library, onUploaded, onClose }: { editor: Editor; library: LibraryImage[]; onUploaded: (m: LibraryImage) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"library" | "url">(library.length ? "library" : "url");
  const [picked, setPicked] = useState<LibraryImage | null>(null);
  const [alt, setAlt] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function insert(src: string, text: string) {
    if (!SAFE_IMAGE.test(src)) return setError("The image address must start with https:// or /.");
    editor.chain().focus().setImage({ src, alt: text.trim() }).run();
    onClose();
  }

  async function upload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.set("file", file);
    try {
      const res = await fetch("/admin/media/upload", { method: "POST", body: fd });
      const body = (await res.json().catch(() => null)) as { ok: boolean; error?: string; media?: LibraryImage } | null;
      if (res.ok && body?.ok && body.media) {
        onUploaded(body.media);
        setPicked(body.media);
        setAlt(body.media.alt);
        setTab("library");
      } else setError(body?.error ?? `Upload failed (${res.status}).`);
    } catch {
      setError("Network error.");
    }
    setBusy(false);
  }

  const enterGuard = (e: KeyboardEvent) => {
    if (e.key === "Enter") e.preventDefault();
    if (e.key === "Escape") onClose();
  };

  return (
    <div className="adm-rte-bar adm-rte-images">
      <div className="adm-actions">
        <button type="button" className="adm-tabbtn" aria-pressed={tab === "library"} onClick={() => setTab("library")}>
          Image library
        </button>
        <button type="button" className="adm-tabbtn" aria-pressed={tab === "url"} onClick={() => setTab("url")}>
          From a link
        </button>
        <label className="adm-tabbtn adm-rte-upload">
          {busy ? "Uploading…" : "Upload new"}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" disabled={busy} onChange={(e) => upload(e.target.files)} hidden />
        </label>
        <button type="button" className="adm-tabbtn" onClick={onClose}>
          Close
        </button>
      </div>

      {tab === "library" ? (
        library.length ? (
          <div className="adm-rte-grid" role="listbox" aria-label="Library images">
            {library.map((m) => (
              <button
                key={m.url}
                type="button"
                role="option"
                aria-selected={picked?.url === m.url}
                className="adm-rte-thumb"
                title={m.note || m.filename}
                onClick={() => {
                  setPicked(m);
                  setAlt(m.alt);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${m.url}?size=thumb`} alt={m.alt} loading="lazy" />
              </button>
            ))}
          </div>
        ) : (
          <p className="adm-hint">The library is empty. Use “Upload new”, or the “From a link” tab.</p>
        )
      ) : (
        <input
          type="text"
          className="field adm-input"
          aria-label="Image address"
          placeholder="https://example.com/picture.jpg"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setError("");
          }}
          onKeyDown={enterGuard}
        />
      )}

      <div className="adm-rte-row">
        <input
          type="text"
          className="field adm-input"
          aria-label="Alt text"
          placeholder="Alt text: describe the picture in a few words"
          value={alt}
          maxLength={200}
          onChange={(e) => setAlt(e.target.value)}
          onKeyDown={enterGuard}
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={tab === "library" ? !picked : !url.trim()}
          onClick={() => insert(tab === "library" ? picked!.url : url.trim(), alt)}
        >
          Insert
        </button>
      </div>
      {error ? <p className="adm-fielderr" role="alert">{error}</p> : null}
    </div>
  );
}

type Mode = "visual" | "markdown" | "preview";

/**
 * Visual post editor. The post is still stored as Markdown: the editor shows it formatted, and every edit is
 * converted back (lib/editor-markdown.ts). The "Markdown" tab edits the raw text, "Preview" shows the public rendering.
 */
export function RichEditor({ initial, media }: { initial: string; media: LibraryImage[] }) {
  const echoed = useFormState()?.values?.content;
  const [md, setMd] = useState(echoed ?? initial);
  const [initialHtml] = useState(() => markdownToHtml(echoed ?? initial));
  const [mode, setMode] = useState<Mode>("visual");
  const [panel, setPanel] = useState<"link" | "image" | null>(null);
  const [library, setLibrary] = useState(media);
  const rawEdited = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        hardBreak: false, // the public renderer has no line breaks inside a paragraph
        link: { openOnClick: false, autolink: false, HTMLAttributes: { rel: "noopener noreferrer" } },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder: "Write your post..." }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: { class: "adm-rte-content prose-post", "aria-label": "Post content", role: "textbox", "aria-multiline": "true" },
      // Nested lists cannot be shown on the public page, so Tab does not indent a list item.
      handleKeyDown: (view, event) => {
        if (event.key !== "Tab" || event.shiftKey) return false;
        const { $from } = view.state.selection;
        for (let d = $from.depth; d > 0; d--) if ($from.node(d).type.name === "listItem") return true; // swallow Tab: no nested lists
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => setMd(htmlToMarkdown(ed.getHTML())),
  });

  // Re-rendered on every transaction (see shouldRerenderOnTransaction), so the active states are always current.
  const s = editor
    ? {
        h2: editor.isActive("heading", { level: 2 }),
        h3: editor.isActive("heading", { level: 3 }),
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        strike: editor.isActive("strike"),
        bullets: editor.isActive("bulletList"),
        numbers: editor.isActive("orderedList"),
        quote: editor.isActive("blockquote"),
        code: editor.isActive("code"),
        codeblock: editor.isActive("codeBlock"),
        link: editor.isActive("link"),
        canUndo: editor.can().undo(),
        canRedo: editor.can().redo(),
      }
    : null;

  function switchTo(next: Mode) {
    if (next === mode) return;
    setPanel(null);
    // Coming back from the raw text: load what was typed there into the editor.
    if (next === "visual" && rawEdited.current && editor) {
      editor.commands.setContent(markdownToHtml(md), { emitUpdate: false });
      rawEdited.current = false;
    }
    setMode(next);
  }

  const chain = () => editor!.chain().focus();

  return (
    <div className="adm-field">
      <div className="flex items-center justify-between">
        <span className="adm-label">Content</span>
        <span className="adm-actions" role="group" aria-label="Editor view">
          {(["visual", "markdown", "preview"] as const).map((m) => (
            <button key={m} type="button" className="adm-tabbtn" aria-pressed={mode === m} onClick={() => switchTo(m)}>
              {m === "visual" ? "Visual" : m === "markdown" ? "Markdown" : "Preview"}
            </button>
          ))}
        </span>
      </div>

      {/* The form field. Always rendered so the text is saved whichever view is open. */}
      <textarea name="content" value={md} readOnly hidden />

      <div className="adm-rte" hidden={mode !== "visual"}>
        <div className="adm-rte-toolbar" role="toolbar" aria-label="Formatting">
          {editor && s ? (
            <>
              <Btn label="Heading 2" active={s.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
                <span className="adm-rte-text">H<sub>2</sub></span>
              </Btn>
              <Btn label="Heading 3" active={s.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
                <span className="adm-rte-text">H<sub>3</sub></span>
              </Btn>
              <Btn label="Bold (Ctrl+B)" active={s.bold} onClick={() => chain().toggleBold().run()}>
                <Icon name="bold" />
              </Btn>
              <Btn label="Italic (Ctrl+I)" active={s.italic} onClick={() => chain().toggleItalic().run()}>
                <Icon name="italic" />
              </Btn>
              <Btn label="Underline (Ctrl+U)" active={s.underline} onClick={() => chain().toggleUnderline().run()}>
                <Icon name="underline" />
              </Btn>
              <Btn label="Strikethrough" active={s.strike} onClick={() => chain().toggleStrike().run()}>
                <Icon name="strike" />
              </Btn>
              <Btn label="Bulleted list" active={s.bullets} onClick={() => chain().toggleBulletList().run()}>
                <Icon name="bullets" />
              </Btn>
              <Btn label="Numbered list" active={s.numbers} onClick={() => chain().toggleOrderedList().run()}>
                <Icon name="numbers" />
              </Btn>
              <Btn label="Quote" active={s.quote} onClick={() => chain().toggleBlockquote().run()}>
                <Icon name="quote" />
              </Btn>
              <Btn label="Inline code" active={s.code} onClick={() => chain().toggleCode().run()}>
                <Icon name="code" />
              </Btn>
              <Btn label="Code block" active={s.codeblock} onClick={() => chain().toggleCodeBlock().run()}>
                <Icon name="codeblock" />
              </Btn>
              <Btn label="Link" active={s.link || panel === "link"} onClick={() => setPanel(panel === "link" ? null : "link")}>
                <Icon name="link" />
              </Btn>
              <Btn label="Divider line" onClick={() => chain().setHorizontalRule().run()}>
                <Icon name="rule" />
              </Btn>
              <Btn label="Undo (Ctrl+Z)" disabled={!s.canUndo} onClick={() => chain().undo().run()}>
                <Icon name="undo" />
              </Btn>
              <Btn label="Redo (Ctrl+Y)" disabled={!s.canRedo} onClick={() => chain().redo().run()}>
                <Icon name="redo" />
              </Btn>
              <Btn label="Insert image" active={panel === "image"} onClick={() => setPanel(panel === "image" ? null : "image")}>
                <Icon name="image" />
              </Btn>
            </>
          ) : (
            <span className="adm-hint">Loading editor…</span>
          )}
        </div>
        {editor && panel === "link" ? <LinkBar editor={editor} onClose={() => setPanel(null)} /> : null}
        {editor && panel === "image" ? (
          <ImagePanel editor={editor} library={library} onUploaded={(m) => setLibrary((l) => [m, ...l.filter((x) => x.url !== m.url)])} onClose={() => setPanel(null)} />
        ) : null}
        <EditorContent editor={editor} />
      </div>

      {mode === "markdown" ? (
        <textarea
          rows={24}
          className="field adm-input adm-mono"
          aria-label="Post content as Markdown"
          value={md}
          onChange={(e) => {
            rawEdited.current = true;
            setMd(e.target.value);
          }}
        />
      ) : null}

      {mode === "preview" ? (
        <div className="adm-card">
          <Markdown source={md || "*Nothing to preview yet.*"} />
        </div>
      ) : null}

      <p className="adm-hint">
        Saved as Markdown. Supported: headings, bold, italic, underline, strikethrough, lists, quotes, code, links, images and dividers. Tables and nested lists are not shown on the site.
      </p>
    </div>
  );
}
