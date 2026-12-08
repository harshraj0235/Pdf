"use client";
import { useActionState } from "react";
import { saveProfile } from "@/app/actions";

export default function ProfileForm({ name, bio, razorpayAccountId }: { name: string; bio: string; razorpayAccountId: string }) {
  const [state, action, pending] = useActionState(saveProfile, undefined);
  return (
    <form action={action}>
      {state?.error && <div className="error">{state.error}</div>}
      {state?.ok && <div className="success">{state.ok}</div>}
      <label htmlFor="name">Store name</label>
      <input id="name" name="name" type="text" defaultValue={name} required />
      <label htmlFor="bio">Bio</label>
      <textarea id="bio" name="bio" defaultValue={bio} style={{ minHeight: 80 }} />
      <label htmlFor="razorpayAccountId">Razorpay Route linked account id (for UPI / INR payouts)</label>
      <input id="razorpayAccountId" name="razorpayAccountId" type="text" defaultValue={razorpayAccountId} placeholder="acc_XXXXXXXXXXXXXX" />
      <div className="hint">Create a linked account under Razorpay Dashboard → Route, then paste its id. Your share of each UPI sale is transferred to it automatically.</div>
      <button className="btn" style={{ marginTop: 14 }} disabled={pending}>Save</button>
    </form>
  );
}
