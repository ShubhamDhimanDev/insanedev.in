"use client";

import { useState } from "react";
import { useFormState } from "../../_components/ui";

/** Shows a new token once, with a copy button. */
export function TokenReveal() {
  const secret = useFormState()?.secret;
  const [copied, setCopied] = useState(false);
  if (!secret) return null;
  return (
    <div className="adm-field">
      <p className="adm-label">Your token</p>
      <pre className="adm-code">{secret}</pre>
      <button
        type="button"
        className="btn btn-outline btn-sm self-start"
        onClick={async () => {
          await navigator.clipboard.writeText(secret);
          setCopied(true);
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
