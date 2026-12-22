"use client";

import { useActionState, useRef, useState } from "react";
import { sendAllOutreachAction } from "../../actions";

type Item = { id: string; subject: string; to: string };

/** "Send all" and its popup. `left` is how many first-contact emails the daily limit still allows. */
export function SendAll({ emails, left }: { emails: Item[]; left: number }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // What the popup is about, fixed when it opens. A new `run` clears the previous result.
  const [popup, setPopup] = useState<{ run: number; emails: Item[]; left: number }>({ run: 0, emails: [], left: 0 });
  if (!emails.length && !popup.run) return null;
  return (
    <>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        disabled={!emails.length}
        onClick={() => {
          setPopup((p) => ({ run: p.run + 1, emails, left }));
          dialog.current?.showModal();
        }}
      >
        Send all{emails.length ? ` (${emails.length})` : ""}
      </button>
      <dialog ref={dialog} className="adm-dialog" aria-labelledby="send-all-title">
        <Popup key={popup.run} emails={popup.emails} left={popup.left} close={() => dialog.current?.close()} />
      </dialog>
    </>
  );
}

function Popup({ emails, left, close }: { emails: Item[]; left: number; close: () => void }) {
  const [state, action, pending] = useActionState(sendAllOutreachAction, null);
  const max = Math.min(emails.length, left);
  const limited = max < emails.length;
  const n = (count: number) => `${count} email${count === 1 ? "" : "s"}`;

  if (state) {
    return (
      <div className="adm-form">
        <h2 id="send-all-title">Send all</h2>
        <p role="status" className={state.ok ? "adm-msg adm-msg-ok" : "adm-msg adm-msg-err"}>
          {state.message}
        </p>
        <div>
          <button type="button" className="btn btn-outline btn-sm" onClick={close}>
            Close
          </button>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="adm-form">
      <h2 id="send-all-title">{!max ? "Nothing can be sent right now" : limited ? `Send up to ${n(max)} now?` : `Send ${n(max)} now?`}</h2>
      {limited ? (
        <p>
          {n(emails.length)} {emails.length === 1 ? "is" : "are"} waiting, and the daily limit allows {left} more in the current 24 hours. {max ? "Sending stops there and the rest stay waiting." : "Try again later."}
        </p>
      ) : null}
      {max ? (
        <>
          <p className="adm-hint">They go out in this order. This cannot be undone.</p>
          <ol>
            {emails.map((m) => (
              <li key={m.id}>
                <input type="hidden" name="ids" value={m.id} />
                {m.subject} <span className="text-muted">to {m.to}</span>
              </li>
            ))}
          </ol>
        </>
      ) : null}
      <div className="flex flex-wrap gap-3">
        {max ? (
          <button className="btn btn-primary btn-sm" disabled={pending}>
            {pending ? "Sending…" : limited ? `Send up to ${max}` : `Send ${n(max)}`}
          </button>
        ) : null}
        <button type="button" className="btn btn-outline btn-sm" onClick={close}>
          {max ? "Cancel" : "Close"}
        </button>
      </div>
    </form>
  );
}
