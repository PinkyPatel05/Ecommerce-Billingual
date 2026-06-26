// backend/routes/reviews.js
import { Router }              from 'express'
import { protect, restrictTo } from '../middleware/auth.js'
import { getReviews, createReview, deleteReview, canReview } from '../controllers/reviewController.js'

const router = Router()

router.get('/',                         getReviews)                                   // GET  /api/reviews?productId=x
router.get('/can-review/:productId',    protect, restrictTo('customer'), canReview)   // GET  /api/reviews/can-review/:productId
router.post('/',                        protect, restrictTo('customer'), createReview) // POST /api/reviews
router.delete('/:id',                   protect, deleteReview)                        // DELETE /api/reviews/:id

export default router