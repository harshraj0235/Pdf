import { env } from "./env";

type Mail = { to: string; subject: string; html: string; text: string };

export async function sendEmail(mail: Mail) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email:dev] to=${mail.to} subject="${mail.subject}"\n${mail.text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, ...mail }),
  });
  if (!res.ok) console.error("[email] send failed", res.status, await res.text());
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function receiptEmail(o: { productTitle: string; amount: string; accessToken: string; licenseKey?: string | null }) {
  const url = `${env.appUrl}/library/${o.accessToken}`;
  const lic = o.licenseKey ? `\nYour license key: ${o.licenseKey}\n` : "";
  return {
    subject: `Your purchase: ${o.productTitle}`,
    text: `Thanks for your purchase of ${o.productTitle} (${o.amount}).\n${lic}\nAccess it any time: ${url}\n\nLost this email? Visit ${env.appUrl}/library and enter your email.`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:520px">
<h2>Thanks for your purchase!</h2>
<p><b>${esc(o.productTitle)}</b> — ${esc(o.amount)}</p>
${o.licenseKey ? `<p>License key: <code style="font-size:16px">${esc(o.licenseKey)}</code></p>` : ""}
<p><a href="${url}" style="background:#111;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Access your purchase</a></p>
<p style="color:#666;font-size:13px">Lost this email? Go to ${env.appUrl}/library and enter your email to get a new link.</p></div>`,
  };
}

export function libraryLinksEmail(links: { title: string; url: string }[]) {
  return {
    subject: "Your purchases",
    text: `Here are links to your purchases:\n\n${links.map((l) => `${l.title}: ${l.url}`).join("\n")}`,
    html: `<div style="font-family:system-ui,sans-serif"><h2>Your purchases</h2><ul>${links
      .map((l) => `<li><a href="${l.url}">${esc(l.title)}</a></li>`)
      .join("")}</ul></div>`,
  };
}
