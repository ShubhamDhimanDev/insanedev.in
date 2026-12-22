"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

/**
 * A button that opens its children in a popup. The children exist only while it is open, so forms start
 * fresh and field ids stay unique. It closes with the Close button or Escape, not by clicking outside,
 * so a stray click never throws away what you typed.
 */
export function Popup({ label, title, className = "adm-row-btn", ariaLabel, children }: { label: ReactNode; title: string; className?: string; ariaLabel?: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
  }, [open]);

  // React passes a popup's close event up to the popup it was opened from, so check whose it is.
  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" aria-label={ariaLabel} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open ? (
        <dialog ref={dialog} className="adm-dialog adm-popup" aria-labelledby={titleId} onClose={(e) => e.target === e.currentTarget && setOpen(false)}>
          <header className="adm-popup-head">
            <h2 id={titleId}>{title}</h2>
            <button type="button" className="adm-row-btn" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </header>
          <div className="adm-popup-body">{children}</div>
        </dialog>
      ) : null}
    </>
  );
}

function Button({ ask, className, children }: { ask?: string; className: string; children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (ask && !confirm(ask)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/** One small button that runs a Server Action with the given fields. `ask` shows a yes/no question first. */
export function ActionButton({ action, fields, ask, className = "adm-row-btn", children }: { action: (fd: FormData) => Promise<void>; fields: Record<string, string>; ask?: string; className?: string; children: ReactNode }) {
  return (
    <form action={action}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <Button ask={ask} className={className}>
        {children}
      </Button>
    </form>
  );
}
