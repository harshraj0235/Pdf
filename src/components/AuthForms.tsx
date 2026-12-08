"use client";
import { useActionState } from "react";
import { login, signup } from "@/app/actions";

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  return (
    <form action={action} className="card">
      {state?.error && <div className="error">{state.error}</div>}
      <label htmlFor="name">Your name or brand</label>
      <input id="name" name="name" type="text" required maxLength={80} />
      <label htmlFor="handle">Store handle</label>
      <input id="handle" name="handle" type="text" required pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" placeholder="yourname" />
      <div className="hint">Your store will be at /s/yourname</div>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      <button className="btn block brand" style={{ marginTop: 18 }} disabled={pending}>{pending ? "Creating…" : "Create store"}</button>
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="card">
      {state?.error && <div className="error">{state.error}</div>}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" required autoComplete="current-password" />
      <button className="btn block" style={{ marginTop: 18 }} disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
    </form>
  );
}
