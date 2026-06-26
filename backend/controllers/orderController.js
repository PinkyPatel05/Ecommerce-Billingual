// backend/controllers/orderController.js
// Stripe payment flow:
//   1. POST /api/orders/payment-intent  → create PaymentIntent, return client_secret
//   2. Frontend collects card with Stripe.js, confirms PaymentIntent
//   3. POST /api/orders                 → create Order row (payment already confirmed)
//   4. POST /api/orders/webhook         → Stripe webhook updates paymentStatus
//
// Order status flow (admin advances):
//   placed → processing → shipped → delivered   (or cancelled at any point)

import Stripe from 'stripe'
import { Order, OrderItem, Product, User, ProductTranslation } from '../models/index.js'
import { sendOrderConfirmation, sendOrderStatusUpdate } from '../utils/email.js'
import { NotificationPreference } from '../models/index.js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

// ── Helper: full order payload for API responses ──────────────────────────────
async function formatOrder(order) {
  const items = await OrderItem.findAll({
    where: { orderId: order.id },
    include: [{
      model: Product,
      as:    'product',
      attributes: ['id', 'imageUrl', 'price'],
      include: [{ model: ProductTranslation, as: 'translations' }],
    }],
  })

  const customer = await User.findByPk(order.userId, { attributes: ['id', 'name', 'email'] })

  return {
    id:                    order.id,
    userId:                order.userId,
    customer:              customer ? { id: customer.id, name: customer.name, email: customer.email } : null,
    total:                 order.total,
    totalUsd:              Number(order.total).toFixed(2),
    status:                order.status,
    paymentStatus:         order.paymentStatus,
    stripePaymentIntentId: order.stripePaymentIntentId,
    shippingName:          order.shippingName,
    shippingEmail:         order.shippingEmail,
    shippingPhone:         order.shippingPhone,
    shippingAddress:       order.shippingAddress,
    createdAt:             order.createdAt,
    updatedAt:             order.updatedAt,
    items: items.map(item => {
      const en = item.product?.translations?.find(t => t.language === 'en')
      return {
        id:              item.id,
        productId:       item.productId,
        productName:     en?.name || '',
        productImageUrl: item.product?.imageUrl || null,
        quantity:        item.quantity,
        priceAtPurchase: item.priceAtPurchase,
        priceUsd:        Number(item.priceAtPurchase).toFixed(2),
        selectedSize:    item.selectedSize,
        selectedColor:   item.selectedColor,
      }
    }),
  }
}

// ── Helper: check if email should be sent based on user prefs ─────────────────
// Returns true if:
//   - No preference row exists yet (user never touched settings → use default = true)
//   - Preference row exists AND the specific toggle is explicitly true
// Returns false ONLY when the row exists AND the toggle is explicitly false.
async function shouldSendEmail(userId, field) {
  const notif = await NotificationPreference.findOne({ where: { userId } })
  if (!notif) return true           // no row → default on
  return notif[field] === true      // explicit check — not just truthy
}

// ── POST /api/orders/payment-intent ──────────────────────────────────────────
export async function createPaymentIntent(req, res, next) {
  try {
    const { amount, currency = 'usd', metadata = {} } = req.body

    if (!amount || isNaN(amount) || amount < 50)
      return res.status(400).json({ message: 'Amount must be at least 50 cents ($0.50).' })

    const paymentIntent = await stripe.paymentIntents.create({
      amount:   Math.round(amount),
      currency,
      metadata: {
        userId: String(req.user.id),
        ...metadata,
      },
      payment_method_types: ['card'],
    })

    return res.json({
      clientSecret:      paymentIntent.client_secret,
      paymentIntentId:   paymentIntent.id,
    })
  } catch (err) {
    if (err.type?.startsWith('Stripe')) {
      return res.status(400).json({ message: err.message })
    }
    next(err)
  }
}

// ── POST /api/orders ──────────────────────────────────────────────────────────
export async function createOrder(req, res, next) {
  try {
    const {
      stripePaymentIntentId,
      items = [],
      shippingName, shippingEmail, shippingPhone, shippingAddress,
    } = req.body

    if (!stripePaymentIntentId)
      return res.status(400).json({ message: 'stripePaymentIntentId is required.' })
    if (!items.length)
      return res.status(400).json({ message: 'Order must contain at least one item.' })

    let pi
    try {
      pi = await stripe.paymentIntents.retrieve(stripePaymentIntentId)
    } catch {
      return res.status(400).json({ message: 'Invalid Stripe PaymentIntent.' })
    }

    if (pi.status !== 'succeeded')
      return res.status(400).json({ message: `Payment not completed. Status: ${pi.status}` })

    const existing = await Order.findOne({ where: { stripePaymentIntentId } })
    if (existing)
      return res.status(409).json({ message: 'Order already created for this payment.' })

    const total = items.reduce((sum, item) =>
      sum + Number(item.priceAtPurchase) * Math.max(1, item.quantity), 0)

    const order = await Order.create({
      userId:                req.user.id,
      total,
      status:                'placed',
      paymentStatus:         'succeeded',
      stripePaymentIntentId,
      shippingName,
      shippingEmail,
      shippingPhone,
      shippingAddress,
    })

    await Promise.all(items.map(async item => {
      await OrderItem.create({
        orderId:         order.id,
        productId:       item.productId,
        quantity:        item.quantity || 1,
        priceAtPurchase: Number(item.priceAtPurchase),
        selectedSize:    item.selectedSize  || null,
        selectedColor:   item.selectedColor || null,
      })
      await Product.decrement('stock', {
        by:    item.quantity || 1,
        where: { id: item.productId },
      }).catch(console.warn)
    }))

    const formatted = await formatOrder(order)

    // Send order confirmation only if emailOrders is enabled
    const customer = await User.findByPk(req.user.id, { attributes: ['id','name','email'] })
    if (customer && await shouldSendEmail(customer.id, 'emailOrders')) {
      sendOrderConfirmation({
        to:              customer.email,
        name:            customer.name,
        orderId:         order.id,
        items:           formatted.items,
        total:           order.total,
        shippingAddress: order.shippingAddress,
      })
    }

    return res.status(201).json({ message: 'Order placed successfully.', data: formatted })
  } catch (err) { next(err) }
}

// ── POST /api/orders/webhook ─────────────────────────────────────────────────
export async function stripeWebhook(req, res) {
  return res.json({ received: true, note: 'Webhooks disabled — test mode only.' })
}

// ── GET /api/orders ───────────────────────────────────────────────────────────
export async function getOrders(req, res, next) {
  try {
    const where = req.user.role === 'admin' ? {} : { userId: req.user.id }
    const orders = await Order.findAll({ where, order: [['created_at', 'DESC']] })
    const data   = await Promise.all(orders.map(formatOrder))
    return res.json({ data })
  } catch (err) { next(err) }
}

// ── GET /api/orders/:id ───────────────────────────────────────────────────────
export async function getOrderById(req, res, next) {
  try {
    const order = await Order.findByPk(req.params.id)
    if (!order) return res.status(404).json({ message: 'Order not found.' })

    if (req.user.role !== 'admin' && order.userId !== req.user.id)
      return res.status(403).json({ message: 'Access denied.' })

    return res.json({ data: await formatOrder(order) })
  } catch (err) { next(err) }
}

// ── PATCH /api/orders/:id/status ─────────────────────────────────────────────
export async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.body
    const allowed    = ['placed', 'processing', 'shipped', 'delivered', 'cancelled']

    if (!allowed.includes(status))
      return res.status(400).json({ message: `Status must be one of: ${allowed.join(', ')}` })

    const order = await Order.findByPk(req.params.id)
    if (!order) return res.status(404).json({ message: 'Order not found.' })

    await order.update({ status })

    // Send status update only if emailOrders is enabled
    const customer = await User.findByPk(order.userId, { attributes: ['id','name','email'] })
    if (customer && await shouldSendEmail(customer.id, 'emailOrders')) {
      sendOrderStatusUpdate({ to: customer.email, name: customer.name, orderId: order.id, status })
    }

    return res.json({ message: 'Order status updated.', data: await formatOrder(order) })
  } catch (err) { next(err) }
}

// ── DELETE /api/orders/:id ────────────────────────────────────────────────────
export async function cancelOrder(req, res, next) {
  try {
    const order = await Order.findByPk(req.params.id)
    if (!order) return res.status(404).json({ message: 'Order not found.' })

    if (req.user.role !== 'admin' && order.userId !== req.user.id)
      return res.status(403).json({ message: 'Access denied.' })

    if (['shipped', 'delivered'].includes(order.status) && req.user.role !== 'admin')
      return res.status(400).json({ message: 'Cannot cancel an order that has already shipped.' })

    await order.update({ status: 'cancelled' })
    return res.json({ message: 'Order cancelled.', data: await formatOrder(order) })
  } catch (err) { next(err) }
}