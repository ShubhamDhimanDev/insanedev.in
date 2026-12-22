"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Line = { name: string; state: "waiting" | "uploading" | "done" | "error"; message?: string };

/** Sends the chosen images one at a time to /admin/media/upload, then refreshes the list. */
export function MediaUploader() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);

  async function upload(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setLines(files.map((f) => ({ name: f.name, state: "waiting" })));
    const set = (i: number, patch: Partial<Line>) => setLines((cur) => cur.map((l, n) => (n === i ? { ...l, ...patch } : l)));
    for (const [i, file] of files.entries()) {
      set(i, { state: "uploading" });
      const fd = new FormData();
      fd.set("file", file);
      try {
        const res = await fetch("/admin/media/upload", { method: "POST", body: fd });
        const body = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
        if (res.ok && body?.ok) set(i, { state: "done" });
        else set(i, { state: "error", message: body?.error ?? `Upload failed (${res.status}).` });
      } catch {
        set(i, { state: "error", message: "Network error." });
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  return (
    <div className="adm-card">
      <h2>Upload images</h2>
      <p className="adm-hint">
        JPG, PNG, WebP, GIF or AVIF, up to 8 MB each. They are resized to 1600 px wide and saved as WebP. After uploading, press View on each one and say
        what it shows: Claude uses that to pick the right image for a post.
      </p>
      <div className="mt-3">
        <input ref={input} type="file" className="w-full" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple disabled={busy} onChange={(e) => upload(Array.from(e.target.files ?? []))} />
      </div>
      {lines.length ? (
        <ul className="mt-3 text-sm">
          {lines.map((l, i) => (
            <li key={i} className={l.state === "error" ? "text-[var(--error)]" : "text-muted"}>
              {l.name}: {l.state === "done" ? "uploaded" : l.state === "error" ? l.message : l.state === "uploading" ? "uploading…" : "waiting"}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
