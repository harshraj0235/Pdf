"use client";
import { useActionState } from "react";
import { createCoupon } from "@/app/actions";

export default function CouponForm() {
  const [state, action, pending] = useActionState(createCoupon, undefined);
  return (
    <form action={action} className="card">
      {state?.error && <div className="error">{state.error}</div>}
      {state?.ok && <div className="success">{state.ok}</div>}
      <div className="row" style={{ alignItems: "flex-end" }}>
        <div style={{ flex: 2, minWidth: 140 }}><label htmlFor="code">Code</label><input id="code" name="code" type="text" required placeholder="LAUNCH20" /></div>
        <div style={{ flex: 1, minWidth: 90 }}><label htmlFor="percentOff">% off</label><input id="percentOff" name="percentOff" type="number" min={1} max={100} required defaultValue={20} /></div>
        <div style={{ flex: 1, minWidth: 90 }}><label htmlFor="maxUses">Max uses</label><input id="maxUses" name="maxUses" type="number" min={1} placeholder="∞" /></div>
        <div style={{ flex: 1, minWidth: 140 }}><label htmlFor="expiresAt">Expires</label><input id="expiresAt" name="expiresAt" type="date" /></div>
        <button className="btn brand" disabled={pending}>Create</button>
      </div>
    </form>
  );
}
