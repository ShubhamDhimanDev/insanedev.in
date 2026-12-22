"use client";

import { createContext, useActionState, useContext, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** What every admin Server Action returns. `values` echoes the form back after a validation error. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  /** Shown once, e.g. a new API token. */
  secret?: string;
} | null;

const Ctx = createContext<ActionState>(null);

export function AdminForm({
  action,
  children,
  className = "",
  id,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <Ctx value={state}>
      <form action={formAction} className={`adm-form ${className}`} id={id}>
        {state?.message ? (
          <p role={state.ok ? "status" : "alert"} className={state.ok ? "adm-msg adm-msg-ok" : "adm-msg adm-msg-err"}>
            {state.message}
          </p>
        ) : null}
        {children}
      </form>
    </Ctx>
  );
}

export const useFormState = () => useContext(Ctx);

export function SubmitButton({
  children,
  pending = "Saving…",
  className = "btn btn-primary btn-sm",
  ...rest
}: { children: ReactNode; pending?: string } & ComponentProps<"button">) {
  const { pending: busy } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={busy} {...rest}>
      {busy ? pending : children}
    </button>
  );
}

/**
 * A button in a table that is one single form, so the result message has a fixed place even when the row leaves
 * the list. The action gets `act` in the field "do".
 */
export function RowButton({ act, ask, busyLabel, children, ...rest }: { act: string; ask?: string; busyLabel?: string } & ComponentProps<"button">) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("do") === act;
  return (
    <button
      type="submit"
      name="do"
      value={act}
      disabled={pending}
      className="adm-row-btn"
      onClick={(e) => {
        if (ask && !confirm(ask)) e.preventDefault();
      }}
      {...rest}
    >
      {mine && busyLabel ? busyLabel : children}
    </button>
  );
}

type FieldProps = { name: string; label: string; hint?: ReactNode; className?: string };

function Shell({ name, label, hint, className = "", children }: FieldProps & { children: ReactNode }) {
  const err = useFormState()?.errors?.[name];
  return (
    <div className={`adm-field ${className}`}>
      <label htmlFor={`f-${name}`} className="adm-label">
        {label}
      </label>
      {children}
      {hint ? <p className="adm-hint">{hint}</p> : null}
      {err ? (
        <p className="adm-fielderr" role="alert">
          {err}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  name,
  label,
  hint,
  className,
  defaultValue = "",
  ...rest
}: FieldProps & { defaultValue?: string | number } & Omit<ComponentProps<"input">, "name" | "defaultValue" | "className">) {
  const echoed = useFormState()?.values?.[name];
  return (
    <Shell name={name} label={label} hint={hint} className={className}>
      <input id={`f-${name}`} name={name} className="field adm-input" defaultValue={echoed ?? defaultValue} {...rest} />
    </Shell>
  );
}

export function TextArea({
  name,
  label,
  hint,
  className,
  defaultValue = "",
  rows = 5,
  ...rest
}: FieldProps & { defaultValue?: string } & Omit<ComponentProps<"textarea">, "name" | "defaultValue" | "className">) {
  const echoed = useFormState()?.values?.[name];
  return (
    <Shell name={name} label={label} hint={hint} className={className}>
      <textarea id={`f-${name}`} name={name} rows={rows} className="field adm-input" defaultValue={echoed ?? defaultValue} {...rest} />
    </Shell>
  );
}

export function SelectField({
  name,
  label,
  hint,
  className,
  defaultValue,
  options,
}: FieldProps & { defaultValue: string; options: readonly { value: string; label: string }[] }) {
  const echoed = useFormState()?.values?.[name];
  return (
    <Shell name={name} label={label} hint={hint} className={className}>
      <select id={`f-${name}`} name={name} className="field adm-input" defaultValue={echoed ?? defaultValue}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}

export function Check({
  name,
  label,
  hint,
  defaultChecked = false,
  value = "on",
}: {
  name: string;
  label: ReactNode;
  hint?: ReactNode;
  defaultChecked?: boolean;
  value?: string;
}) {
  const st = useFormState();
  // After a validation error, show what was submitted. Several boxes can share a name.
  const checked = st?.values ? (st.values[name] ?? "").split("\u0000").includes(value) : defaultChecked;
  return (
    <div className="adm-check">
      <label>
        <input type="checkbox" name={name} value={value} defaultChecked={checked} key={String(checked)} /> <span>{label}</span>
      </label>
      {hint ? <p className="adm-hint">{hint}</p> : null}
    </div>
  );
}

/** Text field with a live character count and a green/amber range hint. */
export function CountedField({
  name,
  label,
  hint,
  defaultValue = "",
  ideal,
  max,
  multiline,
}: FieldProps & { defaultValue?: string; ideal: [number, number]; max: number; multiline?: boolean }) {
  const echoed = useFormState()?.values?.[name];
  const [val, setVal] = useState(echoed ?? defaultValue);
  const n = val.length;
  const good = n >= ideal[0] && n <= ideal[1];
  const Tag = multiline ? "textarea" : "input";
  return (
    <Shell name={name} label={label} hint={hint}>
      <Tag
        id={`f-${name}`}
        name={name}
        className="field adm-input"
        value={val}
        maxLength={max}
        {...(multiline ? { rows: 3 } : {})}
        onChange={(e) => setVal(e.target.value)}
      />
      <p className={`adm-count ${good ? "adm-count-ok" : n === 0 ? "" : "adm-count-warn"}`}>
        {n} characters · aim for {ideal[0]} to {ideal[1]}
      </p>
    </Shell>
  );
}

/** A destructive action behind an extra click. */
export function Confirm({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="adm-confirm">
      <summary className="btn btn-outline btn-sm">{label}</summary>
      <div className="adm-confirm-body">{children}</div>
    </details>
  );
}
