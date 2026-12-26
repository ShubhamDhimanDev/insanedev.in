"use client";

import { useRef, useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { enquirySchema, fieldErrors, type FieldErrors } from "@/lib/schema";
import { CONTACT, SITE } from "@/lib/site";
import { Copy } from "./Copy";

type Status = "idle" | "sending" | "success" | "error";

const clean = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s || undefined;
};

function Err({ id, text }: { id: string; text?: string }) {
  return text ? (
    <p id={id} className="field-error">
      {text}
    </p>
  ) : null;
}

export function EnquiryForm({ projectType }: { projectType?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const form = e.currentTarget;
    const fd = new FormData(form);

    const params = new URLSearchParams(window.location.search);
    const payload = {
      name: clean(fd.get("name")) ?? "",
      email: clean(fd.get("email")) ?? "",
      types: fd.getAll("type").map(String),
      goal: clean(fd.get("goal")) ?? "",
      budget: clean(fd.get("budget")),
      when: clean(fd.get("when")),
      link: clean(fd.get("link")),
      website: String(fd.get("website") ?? ""),
      utm: {
        source: params.get("utm_source") ?? undefined,
        medium: params.get("utm_medium") ?? undefined,
        campaign: params.get("utm_campaign") ?? undefined,
        referrer: document.referrer || undefined,
        page: window.location.pathname,
      },
    };

    track("form_submit");
    const check = enquirySchema.safeParse(payload);
    if (!check.success) {
      const fields = fieldErrors(check.error);
      setErrors(fields);
      setStatus("idle");
      setMessage("");
      track("form_error", { kind: "validation" });
      const first = (["name", "email", "types", "goal", "link"] as const).find((k) => fields[k]);
      const target = first && form.querySelector<HTMLElement>(first === "types" ? "fieldset input" : `[name="${first}"]`);
      target?.focus();
      return;
    }

    setErrors({});
    setStatus("sending");
    setMessage("");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data: { ok?: boolean; fields?: FieldErrors } = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        setStatus("success");
        setMessage(CONTACT.success.replace("{email}", payload.email));
        track("form_success");
        form.reset();
      } else if (res.status === 400 && data.fields) {
        setErrors(data.fields);
        setStatus("idle");
        track("form_error", { kind: "server-validation" });
      } else {
        setStatus("error");
        setMessage(res.status === 429 ? CONTACT.errorRateLimit : CONTACT.errorGeneric);
        track("form_error", { kind: res.status === 429 ? "rate-limit" : "server" });
      }
    } catch {
      setStatus("error");
      setMessage(CONTACT.errorGeneric);
      track("form_error", { kind: "network" });
    }
    statusRef.current?.focus();
  }

  const invalid = (k: keyof FieldErrors) => (errors[k] ? true : undefined);
  const describe = (k: keyof FieldErrors, id: string) => (errors[k] ? id : undefined);

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      noValidate
      onFocus={() => {
        if (!started.current) {
          started.current = true;
          track("form_start");
        }
      }}
      className="grid gap-6 md:grid-cols-2"
      aria-label="Project enquiry"
    >
      <div>
        <label className="field-label" htmlFor="f-name">
          Your name
        </label>
        <input
          id="f-name"
          name="name"
          className="field"
          autoComplete="name"
          required
          maxLength={100}
          aria-invalid={invalid("name")}
          aria-describedby={describe("name", "f-name-err")}
        />
        <Err id="f-name-err" text={errors.name} />
      </div>
      <div>
        <label className="field-label" htmlFor="f-email">
          Email
        </label>
        <input
          id="f-email"
          name="email"
          type="email"
          className="field"
          autoComplete="email"
          required
          maxLength={200}
          aria-invalid={invalid("email")}
          aria-describedby={describe("email", "f-email-err")}
        />
        <Err id="f-email-err" text={errors.email} />
      </div>

      <fieldset className="md:col-span-2" aria-describedby={describe("types", "f-types-err")}>
        <legend className="field-label">What do you need?</legend>
        <div className="flex flex-wrap gap-3">
          {CONTACT.projectTypes.map((t) => (
            <label key={t} className="chip">
              <input type="checkbox" name="type" value={t} defaultChecked={t === projectType} className="visually-hidden" />
              {t}
            </label>
          ))}
        </div>
        <Err id="f-types-err" text={errors.types} />
      </fieldset>

      <div className="md:col-span-2">
        <label className="field-label" htmlFor="f-goal">
          What are you trying to achieve?
        </label>
        <textarea
          id="f-goal"
          name="goal"
          className="field"
          placeholder="Who is it for and what should it do?"
          required
          maxLength={4000}
          aria-invalid={invalid("goal")}
          aria-describedby={describe("goal", "f-goal-err")}
        />
        <Err id="f-goal-err" text={errors.goal} />
      </div>

      <div>
        <label className="field-label" htmlFor="f-budget">
          Budget (optional)
        </label>
        <input
          id="f-budget"
          name="budget"
          className="field"
          placeholder="A rough range is fine"
          maxLength={100}
        />
      </div>
      <div>
        <label className="field-label" htmlFor="f-when">
          When do you want to start?
        </label>
        <select id="f-when" name="when" className="field">
          {CONTACT.timelines.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="md:col-span-2">
        <label className="field-label" htmlFor="f-link">
          Current site or reference (optional)
        </label>
        <input
          id="f-link"
          name="link"
          type="url"
          className="field"
          placeholder="https://"
          maxLength={300}
          aria-invalid={invalid("link")}
          aria-describedby={describe("link", "f-link-err")}
        />
        <Err id="f-link-err" text={errors.link} />
      </div>

      {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
      <div className="visually-hidden" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-3 md:col-span-2">
        <div className="flex flex-wrap items-center gap-5">
          <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
            {status === "sending" ? "Sending…" : "Send enquiry"}
          </button>
          <span className="text-base text-muted">
            <Copy>{CONTACT.privacy}</Copy>{" "}
            <a href="/privacy" className="link">
              Privacy policy
            </a>
          </span>
        </div>
        <div
          ref={statusRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className={`min-h-6 text-base font-medium outline-none ${status === "success" ? "text-ok" : "text-error"}`}
        >
          {message ? <Copy>{message}</Copy> : null}
          {status === "error" ? (
            <>
              {" "}
              <a className="link" href={`mailto:${SITE.email}`} data-track="email_click" data-track-where="form-error">
                {SITE.email}
              </a>
            </>
          ) : null}
        </div>
      </div>
    </form>
  );
}
