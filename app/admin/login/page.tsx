import { redirect } from "next/navigation";
import { Suspense } from "react";
import { loginAction } from "../actions";
import { AdminForm, SubmitButton, TextField } from "../_components/ui";
import { adminConfigured, isAdmin } from "@/lib/server/auth";

async function Login() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="adm-card">
      <h1 className="mb-1 text-2xl font-extrabold tracking-tight">Admin</h1>
      <p className="mb-5 text-sm text-muted">insanedev.in</p>
      {adminConfigured() ? (
        <AdminForm action={loginAction}>
          <TextField name="password" label="Password" type="password" autoComplete="current-password" autoFocus required />
          <SubmitButton pending="Checking…">Log in</SubmitButton>
        </AdminForm>
      ) : (
        <p className="adm-msg adm-msg-err">
          Admin is not set up. Add <code>ADMIN_PASSWORD=your-long-password</code> to <code>.env.local</code> and restart the server.
        </p>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="adm-login">
      <Suspense fallback={null}>
        <Login />
      </Suspense>
    </div>
  );
}
