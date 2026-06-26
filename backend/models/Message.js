// backend/models/Message.js
// Individual chat message within a Conversation.
// senderRole is stored for fast display without joining users.
// isRead tracks whether the recipient has seen the message — used for
// unread badge counts in the admin chat sidebar.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const Message = sequelize.define('Message', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // FK → Conversation (set in associations)
  conversationId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },

  // FK → User who sent this message (set in associations)
  senderId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },

  // Denormalised role so UI can colour-code bubbles without a join
  senderRole: {
    type:      DataTypes.ENUM('customer', 'brand', 'admin'),
    allowNull: false,
  },

  // Message text content
  message: {
    type:      DataTypes.TEXT,
    allowNull: false,
  },

  // Whether the recipient has read this message
  isRead: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: false,
  },

}, {
  tableName:  'messages',
  timestamps: true,  // createdAt required — used for message time display
  indexes: [
    { fields: ['conversation_id'] },
    { fields: ['sender_id']       },
    { fields: ['created_at']      },
  ],
})

export default Message