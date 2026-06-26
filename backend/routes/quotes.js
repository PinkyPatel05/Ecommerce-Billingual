// backend/routes/quotes.js
import { Router }              from 'express'
import { protect, restrictTo } from '../middleware/auth.js'
import { getQuotes, getQuoteById, createQuote, updateQuote } from '../controllers/quoteController.js'

const router = Router()

router.get ('/',    protect, restrictTo('admin','brand'), getQuotes)
router.get ('/:id', protect, restrictTo('admin','brand'), getQuoteById)
router.post('/',    protect, restrictTo('brand'),         createQuote)
router.patch('/:id',protect, restrictTo('admin','brand'), updateQuote)

export default router