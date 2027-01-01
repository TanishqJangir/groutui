import type { Sponsor } from "./rules";

const escape = (text: string) => text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

const font = "font-family:'Mona Sans',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;";
const label = `${font}font-size:13px;line-height:18px;color:#737373;`;
const value = `${font}font-size:17px;line-height:26px;font-weight:500;color:#0a0a0a;text-decoration:none;word-break:break-all;`;

// The sponsor's box from the site, as a mail. Tables and inline styles, since mail apps drop most other CSS.
export function requestMail({ name, href }: Sponsor, email: string) {
  const reply = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Sponsoring Grout UI: ${name}`)}`;
  const row = (title: string, text: string, link: string) =>
    `<tr><td style="background:#f5f5f5;border-radius:3px;padding:16px 24px;"><div style="${label}">${title}</div><a href="${escape(link)}" style="${value}">${escape(text)}</a></td></tr>`;
  return {
    subject: `Grout UI sponsor request: ${name}`,
    text: `Brand: ${name}\nSite: ${href}\nEmail: ${email}\n\nReply to this email to write to them.`,
    html: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;text-align:left;">
<tr><td style="${font}padding:0 0 8px;font-size:56px;line-height:60px;font-weight:700;letter-spacing:-0.045em;color:#0a0a0a;">Grout UI</td></tr>
<tr><td style="${font}padding:0 0 28px;font-size:20px;line-height:28px;font-weight:500;letter-spacing:-0.02em;color:#737373;">A brand wants to sponsor groutui.com</td></tr>
<tr><td>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;border-spacing:0 3px;">
<tr><td style="background:#f5f5f5;border-radius:16px 16px 3px 3px;padding:20px 24px;"><div style="${label}">Sponsor</div><div style="${font}padding-top:44px;font-size:44px;line-height:50px;font-weight:600;letter-spacing:-0.045em;color:#0a0a0a;word-break:break-word;">${escape(name)}</div></td></tr>
${row("Site", href, href)}
${row("Email", email, `mailto:${encodeURIComponent(email)}`)}
<tr><td style="background:#171717;border-radius:3px 3px 16px 16px;"><a href="${escape(reply)}" style="${font}display:block;padding:22px 24px;font-size:17px;line-height:24px;font-weight:500;color:#fafafa;text-decoration:none;">Reply to ${escape(name)} &rarr;</a></td></tr>
</table>
</td></tr>
<tr><td style="${label}padding:20px 0 0;">Sent from the form on groutui.com/sponsor. Nothing has been paid yet.</td></tr>
</table>
</td></tr></table>
</body>
</html>`,
  };
}
