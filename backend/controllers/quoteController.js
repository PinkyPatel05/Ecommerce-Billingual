// backend/controllers/quoteController.js
// B2B service inquiries (Quote requests) from brand users.
// Admin can view all, update status, and reply.
// Brand users can submit and view only their own.

import { Quote, User } from '../models/index.js'
import { sendQuoteUpdate } from '../utils/email.js'
import { NotificationPreference } from '../models/index.js'

function formatQuote(q, user = null) {
  return {
    id:          q.id,
    userId:      q.userId,
    user:        user ? { id: user.id, name: user.name, email: user.email } : null,
    description: q.description,
    quantity:    q.quantity,
    deadline:    q.deadline,
    fabrics:     q.fabrics,
    status:      q.status,
    adminReply:  q.adminReply,
    createdAt:   q.createdAt,
    updatedAt:   q.updatedAt,
  }
}

// ── GET /api/quotes ───────────────────────────────────────────────────────────
export async function getQuotes(req, res, next) {
  try {
    const where = req.user.role === 'admin' ? {} : { userId: req.user.id }
    const quotes = await Quote.findAll({ where, order: [['created_at', 'DESC']] })

    const data = await Promise.all(quotes.map(async q => {
      const user = req.user.role === 'admin'
        ? await User.findByPk(q.userId, { attributes: ['id', 'name', 'email'] })
        : null
      return formatQuote(q, user)
    }))

    return res.json({ data })
  } catch (err) { next(err) }
}

// ── GET /api/quotes/:id ───────────────────────────────────────────────────────
export async function getQuoteById(req, res, next) {
  try {
    const quote = await Quote.findByPk(req.params.id)
    if (!quote) return res.status(404).json({ message: 'Quote not found.' })
    if (req.user.role !== 'admin' && quote.userId !== req.user.id)
      return res.status(403).json({ message: 'Access denied.' })

    const user = req.user.role === 'admin'
      ? await User.findByPk(quote.userId, { attributes: ['id', 'name', 'email'] })
      : null
    return res.json({ data: formatQuote(quote, user) })
  } catch (err) { next(err) }
}

// ── POST /api/quotes ──────────────────────────────────────────────────────────
export async function createQuote(req, res, next) {
  try {
    const { description, quantity, deadline, fabrics } = req.body
    if (!description?.trim())
      return res.status(400).json({ message: 'Description is required.' })

    const quote = await Quote.create({
      userId:      req.user.id,
      description: description.trim(),
      quantity:    quantity ? Number(quantity) : null,
      deadline:    deadline || null,
      fabrics:     fabrics?.trim() || null,
      status:      'pending',
    })

    return res.status(201).json({ message: 'Quote submitted.', data: formatQuote(quote) })
  } catch (err) { next(err) }
}

// ── PATCH /api/quotes/:id ─────────────────────────────────────────────────────
// Admin: update status + reply. Brand: update description/quantity before approval.
export async function updateQuote(req, res, next) {
  try {
    const quote = await Quote.findByPk(req.params.id)
    if (!quote) return res.status(404).json({ message: 'Quote not found.' })

    if (req.user.role === 'admin') {
      const { status, adminReply } = req.body
      const validStatuses = ['pending','in_review','approved','production','completed','rejected']
      if (status && !validStatuses.includes(status))
        return res.status(400).json({ message: `Invalid status.` })
      await quote.update({
        ...(status     !== undefined && { status }),
        ...(adminReply !== undefined && { adminReply: adminReply?.trim() || null }),
      })
    } else {
      // Brand user — can only edit their own pending quote
      if (quote.userId !== req.user.id) return res.status(403).json({ message: 'Access denied.' })
      if (quote.status !== 'pending')
        return res.status(400).json({ message: 'Only pending quotes can be edited.' })
      const { description, quantity, deadline, fabrics } = req.body
      await quote.update({
        ...(description && { description: description.trim() }),
        ...(quantity    !== undefined && { quantity: quantity ? Number(quantity) : null }),
        ...(deadline    !== undefined && { deadline }),
        ...(fabrics     !== undefined && { fabrics: fabrics?.trim() || null }),
      })
    }

    // ── Email notification — only for admin-triggered meaningful status changes ──
    if (req.user.role === 'admin') {
      const notifyStatuses = ['in_review','approved','production','completed','rejected']
      if (notifyStatuses.includes(quote.status)) {
        const brandUser = await User.findByPk(quote.userId, { attributes: ['id','name','email'] })
        if (brandUser) {
          const notif = await NotificationPreference.findOne({ where: { userId: brandUser.id } })

          // notif row missing  → user never saved preferences → use model default (true) → send
          // notif.emailQuotes === true  → explicitly enabled → send
          // notif.emailQuotes === false → explicitly disabled → SKIP
          const shouldSend = !notif || notif.emailQuotes === true

          if (shouldSend) {
            sendQuoteUpdate({
              to:         brandUser.email,
              name:       brandUser.name,
              quoteId:    quote.id,
              status:     quote.status,
              adminReply: quote.adminReply,
            })
          }
        }
      }
    }

    return res.json({ message: 'Quote updated.', data: formatQuote(quote) })
  } catch (err) { next(err) }
}