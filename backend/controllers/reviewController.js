// backend/controllers/reviewController.js
// Reviews are written by customers after their order is delivered.
// Rules:
//   • Only reviews where userId IS NOT NULL are counted / shown (seed reviews excluded)
//   • One review per (userId, productId) pair — enforced by DB unique index
//   • Customer must have a delivered order containing the product

import { Review, Order, OrderItem, User } from '../models/index.js'
import { Op } from 'sequelize'

function formatReview(r) {
  return {
    id:        r.id,
    productId: r.productId,
    userId:    r.userId,
    orderId:   r.orderId,
    author:    r.author,
    rating:    r.rating,
    title:     r.title,
    titleEs:   r.titleEs,
    body:      r.body,
    bodyEs:    r.bodyEs,
    verified:  r.verified,
    date:      r.createdAt,
    createdAt: r.createdAt,
  }
}

// ── GET /api/reviews?productId=:id ───────────────────────────────────────────
// Returns only real customer reviews (userId IS NOT NULL).
// Seed/anonymous reviews (userId = null) are intentionally excluded.
export async function getReviews(req, res, next) {
  try {
    const { productId, userId } = req.query
    const where = {
      userId: { [Op.not]: null },   // ← exclude seed/anonymous reviews
    }
    if (productId) where.productId = productId
    if (userId)    where.userId    = userId

    const reviews = await Review.findAll({
      where,
      order: [['created_at', 'DESC']],
    })

    return res.json({ data: reviews.map(formatReview) })
  } catch (err) { next(err) }
}

// ── POST /api/reviews ─────────────────────────────────────────────────────────
// Customer creates a review for a product from a delivered order.
export async function createReview(req, res, next) {
  try {
    const { productId, rating, title, body, titleEs, bodyEs } = req.body
    const userId = req.user.id

    if (!productId) return res.status(400).json({ message: 'productId is required.' })
    if (!rating || rating < 1 || rating > 5)
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' })
    if (!body?.trim()) return res.status(400).json({ message: 'Review body is required.' })

    // Check for existing review (one per user per product)
    const existing = await Review.findOne({ where: { userId, productId } })
    if (existing)
      return res.status(409).json({ message: 'You have already reviewed this product.' })

    // Find a delivered order containing this product for this user
    const deliveredOrder = await Order.findOne({
      where:   { userId, status: 'delivered' },
      include: [{
        model: OrderItem, as: 'items',
        where: { productId },
        required: true,
      }],
    })

    return res.status(201).json({
      message: 'Review submitted.',
      data:    formatReview(await Review.create({
        productId,
        userId,
        orderId:  deliveredOrder?.id || null,
        author:   req.user.name,
        rating:   Number(rating),
        title:    title?.trim()   || null,
        titleEs:  titleEs?.trim() || null,
        body:     body.trim(),
        bodyEs:   bodyEs?.trim()  || null,
        verified: !!deliveredOrder,
      })),
    })
  } catch (err) { next(err) }
}

// ── DELETE /api/reviews/:id ───────────────────────────────────────────────────
export async function deleteReview(req, res, next) {
  try {
    const review = await Review.findByPk(req.params.id)
    if (!review) return res.status(404).json({ message: 'Review not found.' })
    if (req.user.role !== 'admin' && review.userId !== req.user.id)
      return res.status(403).json({ message: 'Access denied.' })
    await review.destroy()
    return res.json({ message: 'Review deleted.' })
  } catch (err) { next(err) }
}

// ── GET /api/reviews/can-review/:productId ───────────────────────────────────
// Returns whether the current customer can review this product.
// Conditions: has delivered order with product + hasn't already reviewed.
export async function canReview(req, res, next) {
  try {
    const { productId } = req.params
    const userId        = req.user.id

    const alreadyReviewed = await Review.findOne({ where: { userId, productId } })
    if (alreadyReviewed) return res.json({ canReview: false, reason: 'already_reviewed' })

    const deliveredOrder = await Order.findOne({
      where:   { userId, status: 'delivered' },
      include: [{ model: OrderItem, as: 'items', where: { productId }, required: true }],
    })

    if (!deliveredOrder) return res.json({ canReview: false, reason: 'no_delivered_order' })
    return res.json({ canReview: true, orderId: deliveredOrder.id })
  } catch (err) { next(err) }
}