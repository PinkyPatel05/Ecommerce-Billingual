// backend/middleware/auth.js
// Two reusable middleware functions:
//
//  protect(req, res, next)
//    — Verifies the Bearer token in Authorization header
//    — Attaches the decoded user payload to req.user
//    — Rejects with 401 if missing or invalid
//
//  restrictTo(...roles)
//    — Returns middleware that allows only the specified roles
//    — Must be used AFTER protect()

import { verifyToken } from '../utils/jwt.js'
import { User } from '../models/index.js'

/**
 * Verify JWT and attach req.user.
 * Usage:  router.get('/protected', protect, handler)
 */
export async function protect(req, res, next) {
  try {
    // 1. Extract token from "Authorization: Bearer <token>"
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided. Please sign in.' })
    }

    const token = authHeader.split(' ')[1]

    // 2. Verify signature and expiry
    let decoded
    try {
      decoded = verifyToken(token)
    } catch {
      return res.status(401).json({ message: 'Invalid or expired token. Please sign in again.' })
    }

    // 3. Confirm the user still exists in the database
    //    (handles the case where a user was deleted after the token was issued)
    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'name', 'email', 'role'], // never fetch password
    })
    if (!user) {
      return res.status(401).json({ message: 'User account no longer exists.' })
    }

    // 4. Attach user to request for use in downstream handlers
    req.user = user
    next()

  } catch (err) {
    next(err)
  }
}

/**
 * Restrict access to specific roles.
 * Must be called after protect().
 * Usage:  router.delete('/products/:id', protect, restrictTo('admin'), handler)
 *
 * @param  {...string} roles — e.g. 'admin', 'brand', 'customer'
 * @returns Express middleware
 */
export function restrictTo(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${roles.join(' or ')}.`,
      })
    }
    next()
  }
}