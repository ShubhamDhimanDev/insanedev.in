"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

/** Uploads the finished image for one prompt. The server files it in the library and marks the prompt as uploaded. */
export function PromptUpload({ promptId, title }: { promptId: string; title: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.set("file", file);
    fd.set("promptId", promptId);
    try {
      const res = await fetch("/admin/media/upload", { method: "POST", body: fd });
      const body = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (res.ok && body?.ok) router.refresh();
      else setError(body?.error ?? `Upload failed (${res.status}).`);
    } catch {
      setError("Network error.");
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <>
      <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : "Upload image"}
      </button>
      <input ref={input} type="file" hidden aria-label={`Image for ${title}`} accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(e) => upload(e.target.files?.[0])} />
      {error ? (
        <p role="alert" className="w-full text-sm text-error">
          {error}
        </p>
      ) : null}
    </>
  );
}
