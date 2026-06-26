// backend/controllers/contactController.js
// Public contact form submissions — no auth required to submit.
// Admin can view all, reply (opens mailto), and resolve.

import { ContactMessage } from '../models/index.js'
import { sendContactReply } from '../utils/email.js'

function format(m) {
  return {
    id:         m.id,
    name:       m.name,
    email:      m.email,
    subject:    m.subject,
    message:    m.message,
    status:     m.status,
    adminReply: m.adminReply,
    createdAt:  m.createdAt,
    updatedAt:  m.updatedAt,
  }
}

// ── GET /api/contact ──────────────────────────────────────────────────────────
export async function getMessages(req, res, next) {
  try {
    const { status } = req.query
    const where = status ? { status } : {}
    const messages = await ContactMessage.findAll({ where, order: [['created_at','DESC']] })
    return res.json({ data: messages.map(format) })
  } catch (err) { next(err) }
}

// ── POST /api/contact ─────────────────────────────────────────────────────────
export async function createMessage(req, res, next) {
  try {
    const { name, email, subject, message } = req.body
    if (!name?.trim())    return res.status(400).json({ message: 'Name is required.' })
    if (!email?.trim())   return res.status(400).json({ message: 'Email is required.' })
    if (!subject?.trim()) return res.status(400).json({ message: 'Subject is required.' })
    if (!message?.trim()) return res.status(400).json({ message: 'Message is required.' })

    const msg = await ContactMessage.create({
      name:    name.trim(),
      email:   email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      status:  'unread',
    })
    return res.status(201).json({ message: 'Message sent. We will be in touch soon.', data: format(msg) })
  } catch (err) { next(err) }
}

// ── PATCH /api/contact/:id ────────────────────────────────────────────────────
export async function updateMessage(req, res, next) {
  try {
    const msg = await ContactMessage.findByPk(req.params.id)
    if (!msg) return res.status(404).json({ message: 'Message not found.' })

    const { status, adminReply } = req.body
    const validStatuses = ['unread', 'replied', 'resolved']
    if (status && !validStatuses.includes(status))
      return res.status(400).json({ message: 'Invalid status.' })

    await msg.update({
      ...(status     && { status }),
      ...(adminReply !== undefined && { adminReply: adminReply?.trim() || null }),
    })
    return res.json({ message: 'Contact message updated.', data: format(msg) })
  } catch (err) { next(err) }
}

// ── POST /api/contact/:id/reply ──────────────────────────────────────────────
// Admin sends a reply email directly from the UI and saves it as adminReply.
export async function replyToMessage(req, res, next) {
  try {
    const msg = await ContactMessage.findByPk(req.params.id)
    if (!msg) return res.status(404).json({ message: 'Message not found.' })

    const { replyText } = req.body
    if (!replyText?.trim()) return res.status(400).json({ message: 'Reply text is required.' })

    // Save reply and mark as replied
    await msg.update({ adminReply: replyText.trim(), status: 'replied' })

    // Send email to the original sender
    await sendContactReply({
      to:              msg.email,
      name:            msg.name,
      subject:         msg.subject,
      originalMessage: msg.message,
      replyText:       replyText.trim(),
    })

    return res.json({ message: 'Reply sent.', data: format(msg) })
  } catch (err) { next(err) }
}

// ── DELETE /api/contact/:id ───────────────────────────────────────────────────
export async function deleteMessage(req, res, next) {
  try {
    const msg = await ContactMessage.findByPk(req.params.id)
    if (!msg) return res.status(404).json({ message: 'Message not found.' })
    await msg.destroy()
    return res.json({ message: 'Message deleted.' })
  } catch (err) { next(err) }
}