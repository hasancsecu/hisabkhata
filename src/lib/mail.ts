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

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
}): Promise<void> {
  const { to, name, resetUrl } = params;
  const fromEmail = process.env.GMAIL_USER?.trim();
  const transporter = getTransporter();

  const safeName = name
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const html = `
<!doctype html>
<html lang="bn">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px 12px;background:#f8fafc;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#059669;padding:22px 24px;color:#ffffff;">
        <div style="font-size:20px;font-weight:700;">${APP_NAME}</div>
        <div style="font-size:12px;opacity:.9;margin-top:2px;">পাসওয়ার্ড রিসেট অনুরোধ</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <p style="margin:0 0 12px;font-size:15px;">আসসালামু আলাইকুম <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#334155;">
          আপনার ${APP_NAME} অ্যাকাউন্টের পাসওয়ার্ড রিসেট করার অনুরোধ পাওয়া গেছে। নতুন পাসওয়ার্ড সেট করতে নিচের বাটনে ক্লিক করুন:
        </p>
        <p style="margin:0 0 20px;text-align:center;">
          <a href="${resetUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 28px;border-radius:10px;">
            নতুন পাসওয়ার্ড সেট করুন
          </a>
        </p>
        <p style="margin:0 0 10px;font-size:12px;line-height:1.6;color:#64748b;">
          এই লিংকটি <strong>৩০ মিনিটের</strong> জন্য বৈধ এবং শুধুমাত্র একবার ব্যবহার করা যাবে।
        </p>
        <p style="margin:0 0 16px;font-size:12px;line-height:1.6;color:#64748b;">
          বাটন কাজ না করলে নিচের লিংকটি ব্রাউজারে কপি করে খুলুন:<br />
          <a href="${resetUrl}" style="color:#059669;word-break:break-all;">${resetUrl}</a>
        </p>
        <hr style="border:0;border-top:1px solid #e2e8f0;margin:16px 0;" />
        <p style="margin:0;font-size:12px;color:#64748b;">
          আপনি যদি এই অনুরোধ না করে থাকেন, তাহলে এই ইমেইলটি উপেক্ষা করুন — আপনার বর্তমান পাসওয়ার্ড নিরাপদ থাকবে।
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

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

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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

  const html = `
<!doctype html>
<html lang="bn">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,0.06);">
    <!-- Header -->
    <tr>
      <td style="background:linear-gradient(135deg,#059669 0%,#047857 100%);padding:24px 28px;color:#ffffff;">
        <div style="font-size:22px;font-weight:700;letter-spacing:-0.01em;">${APP_NAME}</div>
        <div style="font-size:12px;opacity:0.9;margin-top:2px;">ব্যক্তিগত আয়-ব্যয় ও বাকি/দেনা ট্র্যাকার</div>
        <div style="display:inline-block;margin-top:12px;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.16);font-size:12px;font-weight:600;">
          ${safeSubject}
        </div>
      </td>
    </tr>

    <!-- Body -->
    <tr>
      <td style="padding:26px 28px;">
        <p style="margin:0 0 14px;font-size:15px;color:#0f172a;">
          আসসালামু আলাইকুম <strong>${safeName}</strong>,
        </p>
        <div style="margin:0 0 22px;padding:16px 18px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;font-size:14px;line-height:1.75;color:#334155;">
          ${safeBodyHtml}
        </div>
        <p style="margin:0 0 14px;text-align:center;">
          <a href="${safeAppUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 28px;border-radius:10px;">
            ${APP_NAME} অ্যাপ খুলুন
          </a>
        </p>
        <p style="margin:0;text-align:center;font-size:12px;color:#64748b;">
          লিংক: <a href="${safeAppUrl}" style="color:#059669;text-decoration:underline;word-break:break-all;">${safeAppUrl}</a>
        </p>
      </td>
    </tr>

    <!-- Footer -->
    <tr>
      <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px;text-align:center;">
        <p style="margin:0 0 6px;font-size:12px;color:#64748b;">
          এই বার্তাটি ${APP_NAME} অ্যাডমিন প্যানেল থেকে পাঠানো হয়েছে।
        </p>
        <p style="margin:0;font-size:11px;color:#94a3b8;">
          © ${year} ${APP_NAME} · <a href="${safeAppUrl}" style="color:#059669;text-decoration:none;">${safeAppUrl}</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  const text = [
    `${APP_NAME} — ${subject}`,
    "=".repeat(32),
    "",
    `আসসালামু আলাইকুম ${name},`,
    "",
    message,
    "",
    `অ্যাপ লিংক: ${appUrl}`,
    "",
    `— ${APP_NAME} অ্যাডমিন`,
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
