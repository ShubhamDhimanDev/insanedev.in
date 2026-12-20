import { CopyButton } from "./CopyButton";

/** A fenced code block from a blog post, with a copy button in the corner. */
export function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  return (
    <div className="code-wrap">
      {lang ? (
        <span className="code-lang" aria-hidden="true">
          {lang}
        </span>
      ) : null}
      <CopyButton text={code} iconOnly label="Copy code" doneLabel="Copied" className="code-copy" title="Copy code" />
      <pre data-lang={lang || undefined} tabIndex={0}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
