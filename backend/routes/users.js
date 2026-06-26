// backend/routes/users.js
import { Router }              from 'express'
import { protect, restrictTo } from '../middleware/auth.js'
import { getMe, updateMe, updateNotifications, getUsers } from '../controllers/userController.js'

const router = Router()

router.get ('/me',                    protect, getMe)
router.patch('/me',                   protect, updateMe)
router.patch('/me/notifications',     protect, updateNotifications)
router.get ('/',                      protect, restrictTo('admin'), getUsers)

export default router