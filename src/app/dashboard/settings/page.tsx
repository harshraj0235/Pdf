import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { stripe } from "@/lib/payments";
import ProfileForm from "@/components/ProfileForm";

export const metadata = { title: "Payouts & settings" };

export default async function Settings({ searchParams }: { searchParams: Promise<{ stripe?: string; error?: string }> }) {
  let user = await requireUser();
  const sp = await searchParams;

  // Refresh Connect status when returning from onboarding.
  if (sp.stripe === "return" && env.stripeEnabled && user.stripeAccountId) {
    try {
      const acct = await stripe().accounts.retrieve(user.stripeAccountId);
      user = await db.user.update({ where: { id: user.id }, data: { stripeChargesOn: !!acct.charges_enabled } });
    } catch (e) {
      console.error("[settings] stripe refresh failed", e);
    }
  }

  return (
    <>
      <h1>Payouts &amp; settings</h1>
      {sp.error === "stripe_not_configured" && <div className="error">Stripe isn&apos;t configured on this server yet (STRIPE_SECRET_KEY).</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>Cards, Apple Pay, Google Pay — worldwide (Stripe)</h3>
        {!env.stripeEnabled ? (
          <p className="muted">Not available: the platform owner hasn&apos;t set STRIPE_SECRET_KEY.</p>
        ) : user.stripeChargesOn ? (
          <p><span className="badge green">connected</span> Payments go directly to your Stripe account. <a href="https://connect.stripe.com/express_login" target="_blank" rel="noreferrer">Open Stripe dashboard</a></p>
        ) : (
          <>
            <p className="muted">Connect a Stripe account to accept cards. Stripe pays out to your bank.</p>
            <a className="btn brand" href="/api/connect/stripe">{user.stripeAccountId ? "Finish Stripe setup" : "Connect Stripe"}</a>
          </>
        )}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3>UPI, RuPay, netbanking — India (Razorpay)</h3>
        {!env.razorpayEnabled ? (
          <p className="muted">Not available: the platform owner hasn&apos;t set the Razorpay keys.</p>
        ) : user.razorpayAccountId ? (
          <p><span className="badge green">linked</span> UPI sales are routed to {user.razorpayAccountId}.</p>
        ) : (
          <p className="muted">Add your Razorpay Route linked account id below to receive UPI payouts.</p>
        )}
      </div>

      <div className="card">
        <h3>Profile</h3>
        <ProfileForm name={user.name} bio={user.bio ?? ""} razorpayAccountId={user.razorpayAccountId ?? ""} />
        <p className="hint">Platform fee: {env.platformFeePercent}% per paid sale.</p>
      </div>
    </>
  );
}
