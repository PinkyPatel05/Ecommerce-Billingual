// backend/routes/chat.js
import { Router }  from 'express'
import { protect } from '../middleware/auth.js'
import {
  getConversations, getOrCreateConversation,
  getMessages, sendMessage,
} from '../controllers/chatController.js'

const router = Router()

router.get ('/conversations',                protect, getConversations)
router.post('/conversations',                protect, getOrCreateConversation)
router.get ('/conversations/:id/messages',   protect, getMessages)
router.post('/conversations/:id/messages',   protect, sendMessage)

export default router