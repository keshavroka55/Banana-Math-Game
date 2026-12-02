import { BRAND } from "../../config/brand.js";

const c = BRAND.colors;

// Escape anything a user typed (name, etc.) before it goes into HTML.
export const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (ch) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

// ─── Small reusable blocks ───────────────────────────────────────────────────
export const heading = (text) =>
    `<h2 style="margin:0 0 16px 0;font-size:22px;color:${c.ink};">${text}</h2>`;

export const paragraph = (html, { small = false } = {}) =>
    `<p style="margin:0 0 16px 0;font-size:${small ? 14 : 15}px;line-height:1.6;color:${small ? c.muted : c.text};">${html}</p>`;

export const button = (url, label) => `
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto;">
  <tr>
    <td align="center" style="border-radius:8px;background-color:${c.primary};">
      <a href="${escapeHtml(url)}" target="_blank"
         style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:700;color:${c.onPrimary};text-decoration:none;border-radius:8px;">
        ${label}
      </a>
    </td>
  </tr>
</table>`;

export const checklist = (items) => `
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:8px;">
  ${items.map((item) => `
  <tr><td style="padding:6px 0;font-size:15px;color:${c.text};">
    <span style="color:${c.primaryDark};font-weight:700;">✓</span>&nbsp; ${item}
  </td></tr>`).join("")}
</table>`;

export const fallbackLink = (url) =>
    `<p style="margin:0;font-size:12px;line-height:1.6;color:${c.muted};">
       If the button doesn't work, copy and paste this link into your browser:<br/>
       <a href="${escapeHtml(url)}" style="color:${c.primaryDark};word-break:break-all;">${escapeHtml(url)}</a>
     </p>`;

// ─── The page shell: header + body + footer ──────────────────────────────────
export const emailLayout = ({ title, body, footer = "" }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:${c.bg};font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${c.text};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${c.bg};padding:40px 0;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:${c.card};border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
        <tr>
          <td align="center" style="background-color:${c.primary};padding:30px 24px;">
            <h1 style="margin:0;color:${c.onPrimary};font-size:24px;font-weight:800;">${BRAND.emoji} ${BRAND.name}</h1>
          </td>
        </tr>
        <tr><td style="padding:36px 40px 24px 40px;">${body}</td></tr>
        ${footer ? `<tr><td style="padding:0 40px 32px 40px;border-top:1px solid #eeeeee;"><div style="padding-top:20px;">${footer}</div></td></tr>` : ""}
        <tr>
          <td align="center" style="background-color:${c.footerBg};padding:20px;font-size:12px;color:#999999;">
            © ${new Date().getFullYear()} ${BRAND.name}. All rights reserved.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

// Plain-text version: same sign-off every time.
export const emailText = (...lines) =>
    [...lines, `— The ${BRAND.name} Team`].join("\n\n");
