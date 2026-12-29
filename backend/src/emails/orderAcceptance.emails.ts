const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const formatDeadline = (date: Date): string =>
  date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

const formatMoney = (amount: number, currency: string): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);

const layout = (input: {
  heading: string;
  intro: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footer: string;
}): string => `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f6f7f9;font-family:Arial,sans-serif;color:#1f2937;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px;">
      <h1 style="margin:0 0 16px;font-size:22px;color:#111827;">${escapeHtml(input.heading)}</h1>
      <p style="margin:0 0 16px;line-height:1.6;">${escapeHtml(input.intro)}</p>
      ${input.body}
      <p style="margin:24px 0;">
        <a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:600;">
          ${escapeHtml(input.ctaLabel)}
        </a>
      </p>
      <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6b7280;">${escapeHtml(input.footer)}</p>
    </div>
  </body>
</html>`;

export const orderAcceptanceReminderEmailTemplate = (input: {
  sellerName: string;
  storeName: string;
  orderNumber: string;
  buyerName: string;
  amount: number;
  currency: string;
  deadline: Date;
  orderUrl: string;
}): string =>
  layout({
    heading: "Order waiting for your acceptance",
    intro: `Hi ${input.sellerName}, order ${input.orderNumber} from ${input.buyerName} is waiting for your acceptance.`,
    body: `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:16px;margin:16px 0;">
      <p style="margin:0 0 8px;"><strong>Store:</strong> ${escapeHtml(input.storeName)}</p>
      <p style="margin:0 0 8px;"><strong>Order:</strong> ${escapeHtml(input.orderNumber)}</p>
      <p style="margin:0 0 8px;"><strong>Buyer:</strong> ${escapeHtml(input.buyerName)}</p>
      <p style="margin:0 0 8px;"><strong>Amount:</strong> ${escapeHtml(formatMoney(input.amount, input.currency))}</p>
      <p style="margin:0;"><strong>Accept by:</strong> ${escapeHtml(formatDeadline(input.deadline))} IST</p>
    </div>
    <p style="margin:0 0 16px;line-height:1.6;">If the order is not accepted or cancelled by this time, it will be automatically cancelled and the buyer will be refunded.</p>`,
    ctaLabel: "Review order",
    ctaUrl: input.orderUrl,
    footer:
      "You are receiving this email because an order on your store needs attention.",
  });

export const orderAutoCancelledEmailTemplate = (input: {
  sellerName: string;
  storeName: string;
  orderNumber: string;
  buyerName: string;
  amount: number;
  currency: string;
  orderUrl: string;
}): string =>
  layout({
    heading: "Order automatically cancelled",
    intro: `Hi ${input.sellerName}, order ${input.orderNumber} was automatically cancelled because it was not accepted within 48 hours.`,
    body: `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:16px;margin:16px 0;">
      <p style="margin:0 0 8px;"><strong>Store:</strong> ${escapeHtml(input.storeName)}</p>
      <p style="margin:0 0 8px;"><strong>Order:</strong> ${escapeHtml(input.orderNumber)}</p>
      <p style="margin:0 0 8px;"><strong>Buyer:</strong> ${escapeHtml(input.buyerName)}</p>
      <p style="margin:0;"><strong>Refund amount:</strong> ${escapeHtml(formatMoney(input.amount, input.currency))}</p>
    </div>
    <p style="margin:0 0 16px;line-height:1.6;">The buyer's refund has been started. This cancellation counts toward your store's order acceptance and cancellation health.</p>`,
    ctaLabel: "View order",
    ctaUrl: input.orderUrl,
    footer:
      "You are receiving this email because an order on your store was automatically cancelled.",
  });
