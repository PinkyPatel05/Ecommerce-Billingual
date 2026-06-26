// backend/models/ContactMessage.js
// Messages submitted via the public Contact Us page.
// Sender may not be a registered user — name/email are free-form.
// Admin can reply (stored in adminReply) and mark the thread resolved.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const ContactMessage = sequelize.define('ContactMessage', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // Sender info — not linked to a User account (public form)
  name: {
    type:      DataTypes.STRING(120),
    allowNull: false,
  },

  email: {
    type:      DataTypes.STRING(255),
    allowNull: false,
    validate:  { isEmail: true },
  },

  subject: {
    type:      DataTypes.STRING(200),
    allowNull: false,
  },

  message: {
    type:      DataTypes.TEXT,
    allowNull: false,
  },

  // Workflow status — matches frontend AdminContactMessagesPage
  status: {
    type:         DataTypes.ENUM('unread', 'replied', 'resolved'),
    allowNull:    false,
    defaultValue: 'unread',
  },

  // Admin's reply stored alongside the original message
  adminReply: {
    type:         DataTypes.TEXT,
    allowNull:    true,
    defaultValue: null,
  },

}, {
  tableName: 'contact_messages',
  indexes: [
    { fields: ['status'] },
    { fields: ['email']  },
  ],
})

export default ContactMessage