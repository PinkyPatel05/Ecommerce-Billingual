// backend/routes/contact.js
import { Router }              from 'express'
import { protect, restrictTo } from '../middleware/auth.js'
import { getMessages, createMessage, updateMessage, deleteMessage, replyToMessage } from '../controllers/contactController.js'

const router = Router()

router.get   ('/',    protect, restrictTo('admin'), getMessages)     // GET    /api/contact
router.post  ('/',                                  createMessage)   // POST   /api/contact  (public)
router.patch ('/:id', protect, restrictTo('admin'), updateMessage)   // PATCH  /api/contact/:id
router.post  ('/:id/reply', protect, restrictTo('admin'), replyToMessage) // POST  /api/contact/:id/reply
router.delete('/:id', protect, restrictTo('admin'), deleteMessage)          // DELETE /api/contact/:id

export default router