// backend/models/Conversation.js
// One conversation per (user, admin) pair. Caches last message preview and
// unread count so the sidebar can be rendered without loading all messages.
// In Phase 3 Socket.io will keep these fields in sync in real-time.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const Conversation = sequelize.define('Conversation', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // FK → User (customer or brand participant — set in associations)
  userId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    unique:    true, // one conversation per user with admin
  },

  // FK → User (the admin on the other side — set in associations)
  adminId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: true, // null until an admin responds
  },

  // Denormalised cache — updated on every new message for fast sidebar rendering
  lastMessage: {
    type:      DataTypes.STRING(500),
    allowNull: true,
  },

  lastTimestamp: {
    type:      DataTypes.DATE,
    allowNull: true,
  },

  // Count of messages not yet seen by the admin
  unreadCount: {
    type:         DataTypes.SMALLINT.UNSIGNED,
    allowNull:    false,
    defaultValue: 0,
  },

}, {
  tableName: 'conversations',
})

export default Conversation