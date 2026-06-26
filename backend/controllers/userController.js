// backend/controllers/userController.js
// User profile and notification preference management.
// All routes require authentication. Admin can also list/fetch all users.

import bcrypt from 'bcryptjs'
import { User, Profile, NotificationPreference } from '../models/index.js'

function formatUser(user, profile = null, prefs = null) {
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
    notifications: prefs ? {
      emailOrders:    prefs.emailOrders,
      emailMarketing: prefs.emailMarketing,
      emailQuotes:    prefs.emailQuotes,
      emailProjects:  prefs.emailProjects,
      smsOrders:      prefs.smsOrders,
      smsQuotes:      prefs.smsQuotes,
      smsMarketing:   prefs.smsMarketing,
    } : null,
  }
}

// ── GET /api/users/me ─────────────────────────────────────────────────────────
export async function getMe(req, res, next) {
  try {
    const [profile, prefs] = await Promise.all([
      Profile.findOne({ where: { userId: req.user.id } }),
      NotificationPreference.findOne({ where: { userId: req.user.id } }),
    ])
    return res.json({ data: formatUser(req.user, profile, prefs) })
  } catch (err) { next(err) }
}

// ── PATCH /api/users/me ───────────────────────────────────────────────────────
// Update name, email, password, and profile fields.
export async function updateMe(req, res, next) {
  try {
    const { name, email, password, phone, address, website, industry, companySize } = req.body
    const user = await User.findByPk(req.user.id)

    // Update user core fields
    const userUpdates = {}
    if (name?.trim())  userUpdates.name  = name.trim()
    if (email?.trim()) {
      // Check email uniqueness
      const taken = await User.findOne({ where: { email: email.trim().toLowerCase() } })
      if (taken && taken.id !== user.id)
        return res.status(409).json({ message: 'Email already in use.' })
      userUpdates.email = email.trim().toLowerCase()
    }
    if (password) {
      if (password.length < 6)
        return res.status(400).json({ message: 'Password must be at least 6 characters.' })
      userUpdates.password = await bcrypt.hash(password, 12)
    }
    if (Object.keys(userUpdates).length) await user.update(userUpdates)

    // Upsert profile fields
    const profileUpdates = {}
    if (phone       !== undefined) profileUpdates.phone       = phone       || null
    if (address     !== undefined) profileUpdates.address     = address     || null
    if (website     !== undefined) profileUpdates.website     = website     || null
    if (industry    !== undefined) profileUpdates.industry    = industry    || null
    if (companySize !== undefined) profileUpdates.companySize = companySize || null

    const [profile] = await Profile.findOrCreate({
      where:    { userId: user.id },
      defaults: { userId: user.id },
    })
    if (Object.keys(profileUpdates).length) await profile.update(profileUpdates)

    const prefs = await NotificationPreference.findOne({ where: { userId: user.id } })
    return res.json({ message: 'Profile updated.', data: formatUser(user, profile, prefs) })
  } catch (err) { next(err) }
}

// ── PATCH /api/users/me/notifications ────────────────────────────────────────
export async function updateNotifications(req, res, next) {
  try {
    // Only the fields we expose in the UI — removed: emailMarketing, emailProjects, smsOrders, smsQuotes, smsMarketing
    const fields = ['emailOrders','emailQuotes','smsMarketing']
    const updates = {}
    fields.forEach(f => { if (req.body[f] !== undefined) updates[f] = Boolean(req.body[f]) })

    const [prefs] = await NotificationPreference.findOrCreate({
      where:    { userId: req.user.id },
      defaults: { userId: req.user.id },
    })
    await prefs.update(updates)
    return res.json({ message: 'Notification preferences updated.', data: prefs })
  } catch (err) { next(err) }
}

// ── GET /api/users ────────────────────────────────────────────────────────────
// Admin only — list all users.
export async function getUsers(req, res, next) {
  try {
    const users = await User.findAll({
      attributes: ['id','name','email','role','createdAt'],
      order: [['created_at','DESC']],
    })
    return res.json({ data: users })
  } catch (err) { next(err) }
}