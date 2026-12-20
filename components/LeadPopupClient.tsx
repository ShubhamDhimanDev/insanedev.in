"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { CONSENT_EVENT, getConsent } from "@/lib/consent";
import { enquirySchema, fieldErrors, type FieldErrors } from "@/lib/schema";
import { CONTACT, SITE } from "@/lib/site";
import type { PopupSettings } from "@/lib/settings-types";

const KEY = "lead-popup";
const QUIET_DAYS = 14;
type Status = "idle" | "sending" | "sent" | "error";

/** True while the visitor has seen (or used) the popup recently. */
function recentlySeen() {
  try {
    const at = Number(localStorage.getItem(KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < QUIET_DAYS * 86_400_000;
  } catch {
    return false;
  }
}
function remember() {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* private mode: it may show again next visit */
  }
}

const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.trim() : "");

export function LeadPopupClient({ popup, book }: { popup: PopupSettings; book: { url: string; label: string } | null }) {
  const ref = useRef<HTMLDialogElement>(null);
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [who, setWho] = useState("");
  const [started, setStarted] = useState(false);

  // Open a few seconds after landing, once per visitor (then quiet for two weeks).
  useEffect(() => {
    if (recentlySeen() || location.hash === "#contact") return;
    let retried = false;
    let timer = 0;
    // Wait until the cookie banner has been answered, so two prompts never stack.
    const begin = () => {
      timer = window.setTimeout(function fire() {
        const typing = document.activeElement instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
        const contact = document.getElementById("contact")?.getBoundingClientRect();
        const atForm = contact ? contact.top < innerHeight * 0.8 && contact.bottom > innerHeight * 0.2 : false;
        if (atForm) return; // already looking at the real form
        if (typing && !retried) {
          retried = true;
          timer = window.setTimeout(fire, 8000);
          return;
        }
        if (typing) return;
        setOpen(true);
      }, Math.max(popup.delaySeconds, 1) * 1000);
    };
    if (getConsent()) begin();
    else window.addEventListener(CONSENT_EVENT, begin, { once: true });
    return () => {
      window.removeEventListener(CONSENT_EVENT, begin);
      window.clearTimeout(timer);
    };
  }, [popup.delaySeconds]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.classList.add("lead-lock");
      track("popup_open");
    }
    return () => document.documentElement.classList.remove("lead-lock");
  }, [open]);

  const close = useCallback((how: string) => {
    ref.current?.close();
    document.documentElement.classList.remove("lead-lock");
    setOpen(false);
    remember();
    track("popup_close", { how });
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const params = new URLSearchParams(location.search);
    const payload = {
      name: clean(fd.get("name")),
      email: clean(fd.get("email")),
      types: [clean(fd.get("type"))].filter(Boolean),
      goal: clean(fd.get("goal")),
      website: String(fd.get("website") ?? ""),
      utm: {
        source: params.get("utm_source") ?? undefined,
        medium: params.get("utm_medium") ?? undefined,
        campaign: params.get("utm_campaign") ?? undefined,
        referrer: document.referrer || undefined,
        page: location.pathname,
      },
    };
    track("form_submit", { from: "popup" });
    const check = enquirySchema.safeParse(payload);
    if (!check.success) {
      const fields = fieldErrors(check.error);
      setErrors(fields);
      track("form_error", { kind: "validation", from: "popup" });
      const first = (["name", "email", "types", "goal"] as const).find((k) => fields[k]);
      form.querySelector<HTMLElement>(first === "types" ? "[name=type]" : `[name=${first}]`)?.focus();
      return;
    }
    setErrors({});
    setStatus("sending");
    try {
      const res = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data: { ok?: boolean; fields?: FieldErrors } = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setWho(payload.name.split(" ")[0]);
        setStatus("sent");
        remember();
        track("form_success", { from: "popup" });
      } else if (res.status === 400 && data.fields) {
        setErrors(data.fields);
        setStatus("idle");
      } else {
        setStatus("error");
        track("form_error", { kind: res.status === 429 ? "rate-limit" : "server", from: "popup" });
      }
    } catch {
      setStatus("error");
      track("form_error", { kind: "network", from: "popup" });
    }
  }

  const bad = (k: keyof FieldErrors) => (errors[k] ? true : undefined);
  const err = (k: keyof FieldErrors, id: string) => (errors[k] ? <p id={id} className="field-error">{errors[k]}</p> : null);

  return (
    <dialog
      ref={ref}
      className="lead-dialog"
      aria-labelledby={`${uid}-t`}
      onCancel={(e) => {
        e.preventDefault();
        close("escape");
      }}
      onClick={(e) => {
        // A click on the dimmed area (the dialog element itself, outside the card) closes it.
        if (e.target === e.currentTarget) close("backdrop");
      }}
    >
      <div className="lead-card">
        <button type="button" className="lead-x" aria-label="Close" onClick={() => close("x")}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        {status === "sent" ? (
          <div className="lead-body" role="status">
            <p className="eyebrow">Message sent</p>
            <h2 id={`${uid}-t`} className="lead-title">
              Thanks{who ? `, ${who}` : ""}. I’ve got it.
            </h2>
            <p className="lead-text">I’ll reply by email within one business day. Want to talk sooner?</p>
            <div className="lead-actions">
              {book ? (
                <a href={book.url} rel="noopener" className="btn btn-primary" data-track="booking_click" data-track-where="popup">
                  {book.label} <span aria-hidden="true">↗</span>
                </a>
              ) : null}
              <button type="button" className={`btn ${book ? "btn-outline" : "btn-primary"}`} onClick={() => close("done")}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="lead-body">
            <p className="eyebrow">Free estimate</p>
            <h2 id={`${uid}-t`} className="lead-title">
              {popup.title}
            </h2>
            <p className="lead-text">{popup.text}</p>

            <form
              onSubmit={onSubmit}
              noValidate
              aria-label="Project enquiry"
              onFocus={() => {
                if (!started) {
                  setStarted(true);
                  track("form_start", { from: "popup" });
                }
              }}
              className="lead-form"
            >
              <div>
                <label className="field-label" htmlFor={`${uid}-name`}>
                  Your name
                </label>
                <input id={`${uid}-name`} name="name" className="field" autoComplete="name" required maxLength={100} aria-invalid={bad("name")} />
                {err("name", `${uid}-name-e`)}
              </div>
              <div>
                <label className="field-label" htmlFor={`${uid}-email`}>
                  Email
                </label>
                <input id={`${uid}-email`} name="email" type="email" className="field" autoComplete="email" required maxLength={200} aria-invalid={bad("email")} />
                {err("email", `${uid}-email-e`)}
              </div>
              <div className="lead-wide">
                <label className="field-label" htmlFor={`${uid}-type`}>
                  What do you need?
                </label>
                <select id={`${uid}-type`} name="type" className="field" defaultValue="" aria-invalid={bad("types")}>
                  <option value="" disabled>
                    Choose one
                  </option>
                  {CONTACT.projectTypes.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                {err("types", `${uid}-type-e`)}
              </div>
              <div className="lead-wide">
                <label className="field-label" htmlFor={`${uid}-goal`}>
                  What are you trying to achieve?
                </label>
                <textarea id={`${uid}-goal`} name="goal" className="field" rows={3} placeholder="Who is it for and what should it do?" required maxLength={4000} aria-invalid={bad("goal")} />
                {err("goal", `${uid}-goal-e`)}
              </div>

              {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
              <div className="visually-hidden" aria-hidden="true">
                <label>
                  Website
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              <div className="lead-wide lead-actions">
                <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
                  {status === "sending" ? "Sending…" : popup.button}
                </button>
                {book ? (
                  <a href={book.url} rel="noopener" className="btn btn-outline" data-track="booking_click" data-track-where="popup">
                    {book.label} <span aria-hidden="true">↗</span>
                  </a>
                ) : null}
              </div>
              <p className="lead-wide text-sm text-muted">
                {CONTACT.privacy}{" "}
                <a href="/privacy" className="link">
                  Privacy policy
                </a>
              </p>
              <p className="lead-wide text-base font-medium text-error" role="status" aria-live="polite">
                {status === "error" ? (
                  <>
                    That didn’t send. Please try again, or email{" "}
                    <a className="link" href={`mailto:${SITE.email}`}>
                      {SITE.email}
                    </a>
                    .
                  </>
                ) : null}
              </p>
            </form>
          </div>
        )}
      </div>
    </dialog>
  );
}
