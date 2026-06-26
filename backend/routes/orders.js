// backend/routes/orders.js
import { Router }              from 'express'
import { protect, restrictTo } from '../middleware/auth.js'
import {
  createPaymentIntent,
  createOrder,
  stripeWebhook,
  getOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} from '../controllers/orderController.js'

const router = Router()

// Stripe webhook — raw body required, no auth (Stripe signs the payload)
// Mounted BEFORE express.json() in server.js via /api/orders/webhook
router.post('/webhook', stripeWebhook)

// Payment intent — authenticated customer
router.post('/payment-intent', protect, restrictTo('customer'), createPaymentIntent)

// Order CRUD
router.get ('/',    protect, getOrders)
router.post('/',    protect, restrictTo('customer'), createOrder)
router.get ('/:id', protect, getOrderById)
router.patch('/:id/status', protect, restrictTo('admin'), updateOrderStatus)
router.delete('/:id',       protect, cancelOrder)

export default router