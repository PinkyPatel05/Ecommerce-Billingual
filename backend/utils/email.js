// backend/utils/email.js
// Centralised email sending via Nodemailer.
// Uses SMTP (Gmail/Outlook/any provider) configured in .env
// All HTML templates follow the Linces'CKF brand: Navy #13293D, Gold #D9A441, Cream #F6F3F0

import nodemailer from 'nodemailer'

// ── Create transporter ────────────────────────────────────────────────────────
function getTransporter() {
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST   || 'smtp.gmail.com',
    port:   parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for 587
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
}

const FROM = `"Linces'CKF" <${process.env.SMTP_USER || 'noreply@lincesckf.com'}>`

// ── Shared HTML wrapper ───────────────────────────────────────────────────────
function wrap(content) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Linces'CKF</title>
</head>
<body style="margin:0;padding:0;background:#F6F3F0;font-family:Georgia,serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F6F3F0;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr>
          <td style="background:#13293D;border-radius:16px 16px 0 0;padding:32px 40px;">
            <p style="margin:0;font-family:Georgia,serif;font-size:24px;color:#ffffff;letter-spacing:2px;">
              Linces<span style="color:#D9A441;">'CKF</span>
            </p>
            <p style="margin:6px 0 0;font-size:11px;text-transform:uppercase;letter-spacing:3px;color:rgba(255,255,255,0.5);">
              Premium Silk Garments
            </p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background:#ffffff;padding:40px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
            ${content}
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#13293D;border-radius:0 0 16px 16px;padding:24px 40px;text-align:center;">
            <p style="margin:0;font-size:11px;color:rgba(255,255,255,0.4);">
              © ${new Date().getFullYear()} Linces'CKF · linceswdmwdm@gmail.com
            </p>
            <p style="margin:6px 0 0;font-size:11px;color:rgba(255,255,255,0.3);">
              123 Silk Street, Fashion District
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`
}

// ── Send helper — swallows errors in production so they never break a request ─
async function send(to, subject, html) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`📧 [Email skipped — SMTP not configured] To: ${to} | Subject: ${subject}`)
    return
  }
  try {
    const transporter = getTransporter()
    await transporter.sendMail({ from: FROM, to, subject, html })
    console.log(`📧 Email sent → ${to} (${subject})`)
  } catch (err) {
    console.error(`📧 Email failed → ${to}:`, err.message)
    // Never throw — email failure must not break the main request
  }
}

// ════════════════════════════════════════════════════════════════════════════════
// EMAIL TEMPLATES
// ════════════════════════════════════════════════════════════════════════════════

// ── 1. Order confirmation ─────────────────────────────────────────────────────
export async function sendOrderConfirmation({ to, name, orderId, items, total, shippingAddress }) {
  const itemRows = (items || []).map(item => {
    const unitPriceCents = Number(item.priceAtPurchase) || 0;
    const quantity = Number(item.quantity) || 1;
    const lineTotalCents = unitPriceCents * quantity;
    const lineTotalUSD = Number(lineTotalCents).toFixed(0);
    return `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#13293D;">
        ${item.productName || 'Product'}
        ${item.selectedColor ? `<span style="color:#6b7280;font-size:12px;"> · ${item.selectedColor}</span>` : ''}
        ${item.selectedSize  ? `<span style="color:#6b7280;font-size:12px;"> / ${item.selectedSize}</span>`  : ''}
      </td>
      <td style="padding:12px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#6b7280;text-align:center;">×${quantity}</td>
      <td style="padding:12px 0;border-bottom:1px solid #f3f4f6;font-size:14px;color:#13293D;text-align:right;font-weight:bold;">
        $${lineTotalUSD}
      </td>
    </tr>
  `;
  }).join('')

  const html = wrap(`
    <h1 style="margin:0 0 8px;font-size:28px;color:#13293D;">Order Confirmed! 🎉</h1>
    <p style="margin:0 0 24px;font-size:15px;color:#6b7280;">
      Hi ${name}, your order has been placed successfully.
    </p>

    <!-- Order number -->
    <div style="background:#F6F3F0;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:2px;color:#6b7280;">Order Number</p>
      <p style="margin:4px 0 0;font-size:22px;font-weight:bold;color:#13293D;">#${orderId}</p>
    </div>

    <!-- Items -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <thead>
        <tr>
          <th style="text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#6b7280;padding-bottom:8px;">Item</th>
          <th style="text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#6b7280;padding-bottom:8px;">Qty</th>
          <th style="text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#6b7280;padding-bottom:8px;">Price</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <!-- Total -->
    <div style="background:#13293D;border-radius:12px;padding:16px 20px;margin-bottom:24px;display:flex;justify-content:space-between;">
      <span style="color:rgba(255,255,255,0.7);font-size:14px;">Total</span>
      <span style="color:#D9A441;font-size:20px;font-weight:bold;">$${((Number(total) || 0)).toFixed(2)}</span>
    </div>

    <!-- Shipping -->
    ${shippingAddress ? `
    <div style="border:1px solid #e5e7eb;border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#6b7280;">Shipping To</p>
      <p style="margin:0;font-size:14px;color:#13293D;">${shippingAddress}</p>
    </div>` : ''}

    <!-- CTA -->
    <div style="text-align:center;margin-top:32px;">
      <a href="${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/customer"
        style="background:#D9A441;color:#13293D;text-decoration:none;padding:14px 32px;border-radius:24px;font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;display:inline-block;">
        Track Your Order
      </a>
    </div>

    <p style="margin:32px 0 0;font-size:13px;color:#9ca3af;text-align:center;">
      Thank you for shopping with Linces'CKF. Every piece is crafted with care.
    </p>
  `)

  await send(to, `Order Confirmed #${orderId} — Linces'CKF`, html)
}

// ── 2. Order status update ────────────────────────────────────────────────────
const STATUS_COPY = {
  processing: { emoji: '⚙️', title: 'Your order is being processed',     body: 'Our team has started preparing your silk pieces.' },
  shipped:    { emoji: '📦', title: 'Your order has shipped!',            body: 'Your order is on its way to you.' },
  delivered:  { emoji: '✅', title: 'Your order has been delivered!',     body: 'We hope you love your new silk pieces. Please leave a review!' },
  cancelled:  { emoji: '❌', title: 'Your order has been cancelled',      body: 'Your order has been cancelled. Contact us if you have questions.' },
}

export async function sendOrderStatusUpdate({ to, name, orderId, status }) {
  const copy = STATUS_COPY[status]
  if (!copy) return // only email for known statuses

  const html = wrap(`
    <p style="font-size:32px;margin:0 0 8px;">${copy.emoji}</p>
    <h1 style="margin:0 0 8px;font-size:24px;color:#13293D;">${copy.title}</h1>
    <p style="margin:0 0 24px;font-size:15px;color:#6b7280;">Hi ${name}, ${copy.body}</p>

    <div style="background:#F6F3F0;border-radius:12px;padding:16px 20px;margin-bottom:32px;">
      <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:2px;color:#6b7280;">Order</p>
      <p style="margin:4px 0 0;font-size:20px;font-weight:bold;color:#13293D;">#${orderId}</p>
      <p style="margin:4px 0 0;font-size:13px;color:#D9A441;text-transform:uppercase;letter-spacing:1px;">${status}</p>
    </div>

    <div style="text-align:center;">
      <a href="${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/customer"
        style="background:#13293D;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:24px;font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;display:inline-block;">
        View Order Details
      </a>
    </div>
  `)

  await send(to, `Order #${orderId} — ${copy.title}`, html)
}

// ── 3. Contact reply ──────────────────────────────────────────────────────────
export async function sendContactReply({ to, name, subject, originalMessage, replyText }) {
  const html = wrap(`
    <h1 style="margin:0 0 8px;font-size:24px;color:#13293D;">We've replied to your message</h1>
    <p style="margin:0 0 24px;font-size:15px;color:#6b7280;">
      Hi ${name}, here is our response to your inquiry.
    </p>

    <!-- Original message -->
    <div style="border-left:3px solid #D9A441;padding:12px 16px;background:#F6F3F0;border-radius:0 8px 8px 0;margin-bottom:20px;">
      <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#6b7280;">Your message</p>
      <p style="margin:0;font-size:14px;color:#6b7280;font-style:italic;">"${originalMessage}"</p>
    </div>

    <!-- Reply -->
    <div style="border:1px solid #D9A441;border-radius:12px;padding:20px;margin-bottom:32px;">
      <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#D9A441;">Our response</p>
      <p style="margin:0;font-size:15px;color:#13293D;line-height:1.7;">${replyText}</p>
    </div>

    <p style="margin:0;font-size:13px;color:#9ca3af;text-align:center;">
      If you have further questions, reply to this email
    </p>
  `)

  await send(to, `Re: ${subject} — Linces'CKF`, html)
}

// ── 4. Quote status notification ──────────────────────────────────────────────
export async function sendQuoteUpdate({ to, name, quoteId, status, adminReply }) {
  const statusLabels = {
    in_review: 'under review', approved: 'approved',
    production: 'in production', completed: 'completed', rejected: 'not approved this time',
  }
  const label = statusLabels[status] || status

  const html = wrap(`
    <h1 style="margin:0 0 8px;font-size:24px;color:#13293D;">Quote Update</h1>
    <p style="margin:0 0 24px;font-size:15px;color:#6b7280;">
      Hi ${name}, your quote request #${quoteId} is now <strong style="color:#13293D;">${label}</strong>.
    </p>

    ${adminReply ? `
    <div style="border:1px solid #D9A441;border-radius:12px;padding:20px;margin-bottom:32px;">
      <p style="margin:0 0 4px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#D9A441;">Message from our team</p>
      <p style="margin:0;font-size:15px;color:#13293D;line-height:1.7;">${adminReply}</p>
    </div>` : ''}

    <div style="text-align:center;">
      <a href="${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/brand"
        style="background:#13293D;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:24px;font-size:13px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;display:inline-block;">
        View Quote Dashboard
      </a>
    </div>
  `)

  await send(to, `Quote #${quoteId} Update — Linces'CKF`, html)
}