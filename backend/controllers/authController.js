// backend/controllers/authController.js
//
// register → creates user + profile + notification prefs.
//            Returns the new user object but NO token.
//            The client redirects to the login page — the user must sign in manually.
//
// login    → verifies credentials, returns JWT token + user object.
//            The client stores the token and navigates to the role dashboard.
//
// getMe    → returns the currently authenticated user (requires JWT via protect).

import bcrypt from 'bcryptjs'
import { User, Profile, NotificationPreference } from '../models/index.js'
import { signToken } from '../utils/jwt.js'

// ── Build the safe user payload sent to the client ────────────────────────────
// Password is NEVER included.
function buildUserPayload(user, profile = null) {
  return {
    id:          user.id,
    name:        user.name,
    email:       user.email,
    role:        user.role,
    phone:       profile?.phone       ?? null,
    address:     profile?.address     ?? null,
    website:     profile?.website     ?? null,
    industry:    profile?.industry    ?? null,
    companySize: profile?.companySize ?? null,
  }
}

// ── POST /api/auth/register ───────────────────────────────────────────────────
// Body: { name, email, password, role? }
// Response: { message, user }   ← no token, user must sign in
export async function register(req, res, next) {
  try {
    const { name, email, password, role = 'customer' } = req.body

    // Validation
    if (!name?.trim())    return res.status(400).json({ message: 'Name is required.' })
    if (!email?.trim())   return res.status(400).json({ message: 'Email is required.' })
    if (!password)        return res.status(400).json({ message: 'Password is required.' })
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters.' })
    if (role === 'admin')
      return res.status(403).json({ message: 'Cannot register as admin.' })
    if (!['customer', 'brand'].includes(role))
      return res.status(400).json({ message: 'Role must be customer or brand.' })

    // Email uniqueness
    const existing = await User.findOne({
      where: { email: email.trim().toLowerCase() },
    })
    if (existing)
      return res.status(409).json({ message: 'An account with this email already exists.' })

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12)

    // Create user
    const newUser = await User.create({
      name:     name.trim(),
      email:    email.trim().toLowerCase(),
      password: passwordHash,
      role,
    })

    // Create empty profile row
    const profile = await Profile.create({ userId: newUser.id })

    // Create default notification preferences
    await NotificationPreference.create({ userId: newUser.id })

    // Return user only — NO token. Client must sign in.
    return res.status(201).json({
      message: 'Account created successfully. Please sign in.',
      user:    buildUserPayload(newUser, profile),
    })

  } catch (err) {
    next(err)
  }
}

// ── POST /api/auth/login ──────────────────────────────────────────────────────
// Body: { email, password }
// Response: { message, token, user }
export async function login(req, res, next) {
  try {
    const { email, password } = req.body

    if (!email || !password)
      return res.status(400).json({ message: 'Email and password are required.' })

    // Find user — include password for comparison
    const user = await User.findOne({
      where:      { email: email.trim().toLowerCase() },
      attributes: ['id', 'name', 'email', 'password', 'role'],
    })

    if (!user)
      return res.status(401).json({ message: 'Invalid email or password.' })

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch)
      return res.status(401).json({ message: 'Invalid email or password.' })

    // Load profile
    const profile = await Profile.findOne({ where: { userId: user.id } })

    // Issue JWT — payload contains only non-sensitive fields
    const token = signToken({ id: user.id, role: user.role, email: user.email })

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: buildUserPayload(user, profile),
    })

  } catch (err) {
    next(err)
  }
}

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
// Requires: protect middleware (JWT in Authorization header)
// Response: { user }
export async function getMe(req, res, next) {
  try {
    const profile = await Profile.findOne({ where: { userId: req.user.id } })
    return res.status(200).json({
      user: buildUserPayload(req.user, profile),
    })
  } catch (err) {
    next(err)
  }
}