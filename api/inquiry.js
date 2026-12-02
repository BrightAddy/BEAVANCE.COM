import { handleInquiry } from "../server/inquiry.mjs";

const DEFAULT_TO = "brightaddy40@gmail.com";

async function sendViaResend(record) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const to = process.env.INQUIRY_TO_EMAIL || DEFAULT_TO;
  const from = process.env.INQUIRY_FROM_EMAIL || "Beavance <onboarding@resend.dev>";
  const lines = [
    `Name: ${record.name}`,
    `Email: ${record.email}`,
    `Company: ${record.company}`,
    `Budget: ${record.budget || "Not specified"}`,
    `Submitted: ${record.created}`,
    `ID: ${record.id}`,
    "",
    "Project details:",
    record.need,
  ];
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: record.email,
      subject: `New Beavance inquiry from ${record.name} (${record.company})`,
      text: lines.join("\n"),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`Resend error ${res.status}: ${detail}`);
    throw new Error(`Resend error: ${res.status}`);
  }
  return true;
}

async function sendViaWebhook(record) {
  const webhookUrl = process.env.INQUIRY_WEBHOOK_URL;
  if (!webhookUrl) return false;
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`Webhook error ${res.status}: ${detail}`);
    throw new Error(`Webhook error: ${res.status}`);
  }
  return true;
}

async function deliver(record) {
  const sentEmail = await sendViaResend(record);
  const sentWebhook = await sendViaWebhook(record);
  if (!sentEmail && !sentWebhook) {
    console.error(
      "Inquiry delivery not configured: set RESEND_API_KEY or INQUIRY_WEBHOOK_URL.",
    );
    throw new Error("No inquiry delivery target configured");
  }
}

export async function POST(request) {
  return handleInquiry(request, deliver);
}
