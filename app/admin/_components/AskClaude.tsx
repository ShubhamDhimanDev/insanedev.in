import { CopyButton } from "@/components/CopyButton";
import { Popup } from "./Popup";

/** A header button with ready-made requests to paste into a chat with Claude. */
export function AskClaude({ intro, examples }: { intro: string; examples: string[] }) {
  return (
    <Popup label="Ask Claude" title="Ask Claude" className="btn btn-outline btn-sm">
      <p className="adm-hint">{intro} Copy a request:</p>
      <div>
        {examples.map((t) => (
          <div key={t} className="adm-copyrow">
            <p className="min-w-0 text-sm text-text-2">{t}</p>
            <CopyButton text={t} label="Copy" className="adm-row-btn adm-copy shrink-0" />
          </div>
        ))}
      </div>
    </Popup>
  );
}
