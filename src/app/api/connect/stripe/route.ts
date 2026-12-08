import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { env } from "@/lib/env";
import { stripe } from "@/lib/payments";

// Starts (or resumes) Stripe Connect Express onboarding for the seller.
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(`${env.appUrl}/login`);
  if (!env.stripeEnabled) return NextResponse.redirect(`${env.appUrl}/dashboard/settings?error=stripe_not_configured`);

  let accountId = user.stripeAccountId;
  if (!accountId) {
    const acct = await stripe().accounts.create({
      type: "express",
      email: user.email,
      capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
      business_profile: { url: `${env.appUrl}/s/${user.handle}`, product_description: "Digital products" },
    });
    accountId = acct.id;
    await db.user.update({ where: { id: user.id }, data: { stripeAccountId: accountId } });
  }
  const link = await stripe().accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${env.appUrl}/api/connect/stripe`,
    return_url: `${env.appUrl}/dashboard/settings?stripe=return`,
  });
  return NextResponse.redirect(link.url);
}
