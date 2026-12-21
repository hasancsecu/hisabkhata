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

export async function sendDueReminderEmail(params: {
  to: string;
  name: string;
  dues: Array<{
    counterpartyName: string;
    direction: "PAYABLE" | "RECEIVABLE";
    remainingFormatted: string;
    dueDateLabel: string;
    overdue: boolean;
  }>;
}): Promise<void> {
  const { to, name, dues } = params;
  const fromEmail = process.env.GMAIL_USER?.trim();
  const transporter = getTransporter();

  const escapeHtml = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const rowsHtml = dues
    .map(
      (d) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:13px;">
          <strong>${escapeHtml(d.counterpartyName)}</strong><br/>
          <span style="color:${d.direction === "RECEIVABLE" ? "#0284c7" : "#d97706"};font-size:11px;">
            ${d.direction === "RECEIVABLE" ? "আমি পাব (পাওনা)" : "আমি দেব (দেনা)"}
          </span>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:12px;color:${d.overdue ? "#dc2626" : "#64748b"};">
          ${escapeHtml(d.dueDateLabel)}${d.overdue ? " (মেয়াদোত্তীর্ণ)" : ""}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;text-align:right;">
          ${escapeHtml(d.remainingFormatted)}
        </td>
      </tr>`
    )
    .join("");

  const html = `
<!doctype html>
<html lang="bn">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px 12px;background:#f8fafc;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
    <tr>
      <td style="background:#059669;padding:20px 24px;color:#ffffff;">
        <div style="font-size:19px;font-weight:700;">${APP_NAME} — বাকি ও দেনার রিমাইন্ডার</div>
        <div style="font-size:12px;opacity:.9;margin-top:2px;">আপনার চলমান পাওনা ও দেনার সংক্ষিপ্ত তালিকা</div>
      </td>
    </tr>
    <tr>
      <td style="padding:20px 24px;">
        <p style="margin:0 0 14px;font-size:14px;">আসসালামু আলাইকুম <strong>${escapeHtml(name)}</strong>,</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="padding:8px;text-align:left;font-size:12px;color:#475569;">ব্যক্তি/প্রতিষ্ঠান</th>
              <th style="padding:8px;text-align:left;font-size:12px;color:#475569;">তারিখ</th>
              <th style="padding:8px;text-align:right;font-size:12px;color:#475569;">বাকি</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

  const text = [
    `আসসালামু আলাইকুম ${name},`,
    "",
    `${APP_NAME} — চলমান বাকি ও দেনার রিমাইন্ডার:`,
    ...dues.map(
      (d) =>
        `- ${d.counterpartyName} (${d.direction === "RECEIVABLE" ? "পাওনা" : "দেনা"}): ${d.remainingFormatted} | তারিখ: ${d.dueDateLabel}${d.overdue ? " (মেয়াদোত্তীর্ণ)" : ""}`
    ),
  ].join("\n");

  await transporter.sendMail({
    from: `"${APP_NAME}" <${fromEmail}>`,
    to,
    subject: `${APP_NAME} — বাকি ও দেনার রিমাইন্ডার`,
    text,
    html,
  });
}
