// backend/routes/auth.js
// Auth routes:
//   POST /api/auth/register  — create new account
//   POST /api/auth/login     — sign in, receive JWT
//   GET  /api/auth/me        — get current user (requires JWT)

import { Router } from 'express'
import { register, login, getMe } from '../controllers/authController.js'
import { protect } from '../middleware/auth.js'

const router = Router()

router.post('/register', register)
router.post('/login',    login)
router.get ('/me',       protect, getMe)  // protected — requires valid JWT

export default router