// backend/routes/products.js
// IMPORTANT: specific named paths (categories, translate-preview) MUST be
// registered BEFORE the /:id wildcard, otherwise Express matches them as IDs.

import { Router }              from 'express'
import { protect, restrictTo } from '../middleware/auth.js'
import {
  getProducts,
  getProductById,
  getCategories,
  createProduct,
  updateProduct,
  deleteProduct,
  translatePreview,
} from '../controllers/productController.js'

const router = Router()

// ── Named static paths first (before /:id) ───────────────────────────────────
router.get ('/categories',        getCategories)                                   // GET  /api/products/categories
router.post('/translate-preview', protect, restrictTo('admin'), translatePreview)  // POST /api/products/translate-preview

// ── Root ──────────────────────────────────────────────────────────────────────
router.get ('/', getProducts)                                                      // GET  /api/products
router.post('/', protect, restrictTo('admin'), createProduct)                      // POST /api/products

// ── Dynamic :id (after all static paths) ─────────────────────────────────────
router.get   ('/:id', getProductById)                                              // GET    /api/products/:id
router.put   ('/:id', protect, restrictTo('admin'), updateProduct)                 // PUT    /api/products/:id
router.delete('/:id', protect, restrictTo('admin'), deleteProduct)                 // DELETE /api/products/:id

export default router