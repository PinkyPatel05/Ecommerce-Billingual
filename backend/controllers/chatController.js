// backend/controllers/chatController.js
// One conversation per (user, admin). Messages flow bidirectionally.
// Socket.io real-time is wired in server.js — this REST layer handles
// initial load and message history. Socket emits happen here via app.get('io').

import { Conversation, Message, User } from '../models/index.js'
import { Op, Sequelize } from 'sequelize'

function formatConversation(conv, user = null) {
  return {
    id:            conv.id,
    userId:        conv.userId,
    adminId:       conv.adminId,
    // Flat fields used by AdminChatPage for sidebar display
    userName:      user?.name  || 'Unknown',
    userRole:      user?.role  || 'customer',
    userId_:       user?.id    || conv.userId,
    lastMessage:   conv.lastMessage,
    lastTimestamp: conv.lastTimestamp,
    unreadCount:   conv.unreadCount,
    createdAt:     conv.createdAt,
  }
}

function formatMessage(msg) {
  return {
    id:             msg.id,
    conversationId: msg.conversationId,
    senderId:       msg.senderId,
    senderRole:     msg.senderRole,
    message:        msg.message,
    isRead:         msg.isRead,
    createdAt:      msg.createdAt,
  }
}

// ── GET /api/chat/conversations ───────────────────────────────────────────────
// Admin: all conversations. User: own conversation only.
export async function getConversations(req, res, next) {
  try {
    const where = req.user.role === 'admin' ? {} : { userId: req.user.id }
    const convs = await Conversation.findAll({ where, order: [[Sequelize.literal('COALESCE(last_timestamp, created_at)'), 'DESC']] })

    const data = await Promise.all(convs.map(async conv => {
      const user = await User.findByPk(conv.userId, { attributes: ['id','name','role'] })
      return formatConversation(conv, user)
    }))

    // Filter out conversations where the conversation owner is an admin
    const filtered = data.filter(c => c.userRole !== 'admin')

    return res.json({ data: filtered })
  } catch (err) { next(err) }
}

// ── POST /api/chat/conversations ──────────────────────────────────────────────
// User starts a conversation (or returns existing one).
export async function getOrCreateConversation(req, res, next) {
  try {
    // Admins should not create personal conversations — they reply via AdminChatPage
    if (req.user.role === 'admin') {
      return res.status(403).json({ message: 'Admins do not have personal chat conversations.' })
    }
    const [conv, created] = await Conversation.findOrCreate({
      where:    { userId: req.user.id },
      defaults: { userId: req.user.id, unreadCount: 0 },
    })
    const user = await User.findByPk(conv.userId, { attributes: ['id','name','role'] })
    return res.status(created ? 201 : 200).json({ data: formatConversation(conv, user) })
  } catch (err) { next(err) }
}

// ── GET /api/chat/conversations/:id/messages ──────────────────────────────────
export async function getMessages(req, res, next) {
  try {
    const conv = await Conversation.findByPk(req.params.id)
    if (!conv) return res.status(404).json({ message: 'Conversation not found.' })
    if (req.user.role !== 'admin' && conv.userId !== req.user.id)
      return res.status(403).json({ message: 'Access denied.' })

    const messages = await Message.findAll({
      where: { conversationId: conv.id },
      order: [['created_at', 'ASC']],
    })

    // Mark messages as read based on who is viewing
    if (req.user.role === 'admin') {
      // Admin viewing: mark all user messages as read, reset unread count
      await Message.update(
        { isRead: true },
        { where: { conversationId: conv.id, isRead: false, senderRole: { [Op.ne]: 'admin' } } }
      )
      await conv.update({ unreadCount: 0 })
    } else {
      // User (customer/brand) viewing their own chat: mark admin messages as read
      await Message.update(
        { isRead: true },
        { where: { conversationId: conv.id, isRead: false, senderRole: 'admin' } }
      )
      // Don't change unreadCount here — that tracks admin's unread
    }

    return res.json({ data: messages.map(formatMessage) })
  } catch (err) { next(err) }
}

// ── POST /api/chat/conversations/:id/messages ─────────────────────────────────
export async function sendMessage(req, res, next) {
  try {
    const { message } = req.body
    if (!message?.trim()) return res.status(400).json({ message: 'Message text is required.' })

    const conv = await Conversation.findByPk(req.params.id)
    if (!conv) return res.status(404).json({ message: 'Conversation not found.' })
    if (req.user.role !== 'admin' && conv.userId !== req.user.id)
      return res.status(403).json({ message: 'Access denied.' })

    const msg = await Message.create({
      conversationId: conv.id,
      senderId:       req.user.id,
      senderRole:     req.user.role,
      message:        message.trim(),
      isRead:         false,
    })

    // Update conversation sidebar cache
    // unreadCount tracks messages waiting for ADMIN to read (from users)
    const newUnread = req.user.role !== 'admin' ? (conv.unreadCount || 0) + 1 : conv.unreadCount
    await conv.update({
      lastMessage:   message.trim().substring(0, 100),
      lastTimestamp: new Date(),
      unreadCount:   newUnread,
      ...(req.user.role === 'admin' && { adminId: req.user.id }),
    })

    const formatted = formatMessage(msg)

    const io = req.app.get('io')
    if (io) {
      // Always emit to the specific conversation room (both parties see the message)
      io.to(`conv_${conv.id}`).emit('new_message', formatted)

      // If the sender is NOT admin, also notify the admin_room so the
      // AdminLayout badge increments in real time without polling
      if (req.user.role !== 'admin') {
        io.to('admin_room').emit('new_message', formatted)
      }
    }

    return res.status(201).json({ data: formatted })
  } catch (err) { next(err) }
}