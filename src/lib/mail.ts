import nodemailer, { type Transporter } from "nodemailer";
import { APP_NAME } from "./constants";

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter {
  const user = process.env.GMAIL_USER?.trim();
  const rawPass = process.env.GMAIL_APP_PASSWORD?.trim();
  const pass = rawPass ? rawPass.replace(/\s+/g, "") : "";

  if (!user || !pass) {
    throw new Error("GMAIL_USER or GMAIL_APP_PASSWORD is not configured.");
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });
  }

  return cachedTransporter;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderEmailLayout(params: {
  eyebrow: string;
  title: string;
  bodyHtml: string;
}): string {
  const { eyebrow, title, bodyHtml } = params;
  const year = new Date().getFullYear();

  return `
<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
</head>
<body style="margin:0;padding:32px 16px;background-color:#f6f8fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Bengali',sans-serif;color:#111827;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;">
    <tr>
      <td style="padding:0 4px 14px;">
        <span style="font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#059669;">${APP_NAME}</span>
      </td>
    </tr>
    <tr>
      <td style="background:#ffffff;border:1px solid #e5e7eb;border-top:3px solid #059669;border-radius:12px;padding:28px;">
        <div style="font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#6b7280;margin-bottom:6px;">
          ${eyebrow}
        </div>
        <h1 style="margin:0 0 20px;font-size:19px;line-height:1.4;font-weight:700;color:#111827;">
          ${title}
        </h1>
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 4px 0;text-align:center;">
        <p style="margin:0;font-size:12px;color:#9ca3af;">
          © ${year} ${APP_NAME}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<void> {
  const { to, name, resetUrl } = params;
  const fromEmail = process.env.GMAIL_USER?.trim();
  const transporter = getTransporter();

  const safeName = escapeHtml(name);
  const safeResetUrl = escapeHtml(resetUrl);

  const html = renderEmailLayout({
    eyebrow: "নিরাপত্তা",
    title: "পাসওয়ার্ড রিসেট অনুরোধ",
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#374151;">
        আসসালামু আলাইকুম <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.7;color:#4b5563;">
        আপনার ${APP_NAME} অ্যাকাউন্টের পাসওয়ার্ড রিসেট করার অনুরোধ পাওয়া গেছে। নতুন পাসওয়ার্ড সেট করতে নিচের বাটনে ক্লিক করুন:
      </p>
      <p style="margin:0 0 22px;">
        <a href="${safeResetUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
          নতুন পাসওয়ার্ড সেট করুন
        </a>
      </p>
      <p style="margin:0 0 10px;font-size:12px;line-height:1.6;color:#6b7280;">
        এই লিংকটি ৩০ মিনিটের জন্য বৈধ এবং শুধুমাত্র একবার ব্যবহার করা যাবে।
      </p>
      <p style="margin:0 0 18px;font-size:12px;line-height:1.6;color:#6b7280;">
        বাটন কাজ না করলে নিচের লিংকটি ব্রাউজারে খুলুন:<br />
        <a href="${safeResetUrl}" style="color:#059669;word-break:break-all;">${safeResetUrl}</a>
      </p>
      <div style="border-top:1px solid #f3f4f6;padding-top:14px;font-size:12px;line-height:1.6;color:#9ca3af;">
        আপনি এই অনুরোধ না করে থাকলে এই ইমেইলটি উপেক্ষা করুন — আপনার বর্তমান পাসওয়ার্ড নিরাপদ থাকবে।
      </div>
    `,
  });

  const text = [
    `আসসালামু আলাইকুম ${name},`,
    "",
    `আপনার ${APP_NAME} অ্যাকাউন্টের পাসওয়ার্ড রিসেট করতে নিচের লিংকে যান:`,
    resetUrl,
    "",
    "এই লিংকটি ৩০ মিনিটের জন্য বৈধ এবং একবারই ব্যবহার করা যাবে।",
    "আপনি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন।",
  ].join("\n");

  await transporter.sendMail({
    from: `"${APP_NAME}" <${fromEmail}>`,
    to,
    subject: `${APP_NAME} — পাসওয়ার্ড রিসেট লিংক`,
    text,
    html,
  });
}

export async function sendAdminEmail(params: {
  to: string;
  name: string;
  subject: string;
  message: string;
  appUrl: string;
}): Promise<void> {
  const { to, name, subject, message, appUrl } = params;
  const fromEmail = process.env.GMAIL_USER?.trim();
  const transporter = getTransporter();

  const safeName = escapeHtml(name);
  const safeSubject = escapeHtml(subject);
  const safeBodyHtml = escapeHtml(message).replace(/\r?\n/g, "<br />");
  const safeAppUrl = escapeHtml(appUrl.replace(/\/$/, ""));
  const year = new Date().getFullYear();

  const html = renderEmailLayout({
    eyebrow: "বিজ্ঞপ্তি",
    title: safeSubject,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.7;color:#374151;">
        আসসালামু আলাইকুম <strong>${safeName}</strong>,
      </p>
      <div style="margin:0 0 24px;font-size:14px;line-height:1.75;color:#374151;">
        ${safeBodyHtml}
      </div>
      <p style="margin:0;">
        <a href="${safeAppUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 22px;border-radius:8px;">
          ${APP_NAME} অ্যাপ খুলুন
        </a>
      </p>
    `,
  });

  const text = [
    `${APP_NAME} — ${subject}`,
    "",
    `আসসালামু আলাইকুম ${name},`,
    "",
    message,
    "",
    `অ্যাপ লিংক: ${appUrl}`,
    "",
    `© ${year} ${APP_NAME}`,
  ].join("\n");

  await transporter.sendMail({
    from: `"${APP_NAME}" <${fromEmail}>`,
    to,
    subject: `${APP_NAME} — ${subject}`,
    text,
    html,
  });
}

const DEFAULT_ADMIN_CONTACT_EMAIL = "hasan.sourav.se@gmail.com";

export async function sendContactAdminEmail(params: {
  fromName: string;
  fromEmail: string;
  subject: string;
  message: string;
}): Promise<void> {
  const { fromName, fromEmail, subject, message } = params;
  const senderEmail = process.env.GMAIL_USER?.trim();
  const adminEmail =
    process.env.ADMIN_CONTACT_EMAIL?.trim() || DEFAULT_ADMIN_CONTACT_EMAIL;
  const transporter = getTransporter();

  const safeName = escapeHtml(fromName);
  const safeEmail = escapeHtml(fromEmail);
  const safeSubject = escapeHtml(subject);
  const safeBodyHtml = escapeHtml(message).replace(/\r?\n/g, "<br />");
  const year = new Date().getFullYear();

  const html = renderEmailLayout({
    eyebrow: "যোগাযোগ ও সহায়তা",
    title: safeSubject,
    bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;">
        <tr>
          <td style="padding:12px 14px;font-size:13px;line-height:1.6;color:#374151;">
            <div><span style="color:#6b7280;">প্রেরক:</span> <strong>${safeName}</strong></div>
            <div><span style="color:#6b7280;">ইমেইল:</span> <a href="mailto:${safeEmail}" style="color:#059669;text-decoration:none;">${safeEmail}</a></div>
          </td>
        </tr>
      </table>
      <div style="font-size:14px;line-height:1.75;color:#1f2937;">
        ${safeBodyHtml}
      </div>
    `,
  });

  const text = [
    `${APP_NAME} — ব্যবহারকারীর বার্তা`,
    `বিষয়: ${subject}`,
    `প্রেরক: ${fromName} (${fromEmail})`,
    "",
    message,
    "",
    `© ${year} ${APP_NAME}`,
  ].join("\n");

  await transporter.sendMail({
    from: `"${APP_NAME}" <${senderEmail}>`,
    to: adminEmail,
    replyTo: fromEmail,
    subject: `[${APP_NAME} যোগাযোগ] ${subject}`,
    text,
    html,
  });
}
