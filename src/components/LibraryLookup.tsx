"use client";
import { useActionState } from "react";
import { emailLibraryLinks } from "@/app/actions";

export default function LibraryLookup() {
  const [state, action, pending] = useActionState(emailLibraryLinks, undefined);
  return (
    <form action={action} className="card">
      {state?.error && <div className="error">{state.error}</div>}
      {state?.ok && <div className="success">{state.ok}</div>}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required />
      <button className="btn block" style={{ marginTop: 14 }} disabled={pending}>Email me my links</button>
    </form>
  );
}
