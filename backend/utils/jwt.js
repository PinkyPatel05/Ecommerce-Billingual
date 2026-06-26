// backend/utils/jwt.js
// Centralised JWT helpers.
// All token creation and verification goes through here so
// the algorithm, expiry, and secret are only configured once.

import jwt from 'jsonwebtoken'

const SECRET  = process.env.JWT_SECRET  || 'fallback_secret_change_in_production'
const EXPIRES = process.env.JWT_EXPIRES_IN || '7d'

/**
 * Generate a signed JWT for a user.
 * Payload contains only non-sensitive fields — never include password.
 * @param   {{ id: number, role: string, email: string }} payload
 * @returns {string} signed JWT
 */
export function signToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES })
}

/**
 * Verify a JWT and return its decoded payload.
 * Throws a JsonWebTokenError if the token is invalid or expired.
 * @param   {string} token
 * @returns {{ id: number, role: string, email: string, iat: number, exp: number }}
 */
export function verifyToken(token) {
  return jwt.verify(token, SECRET)
}