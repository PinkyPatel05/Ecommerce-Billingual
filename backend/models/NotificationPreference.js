// backend/models/NotificationPreference.js
// Stores per-user notification toggle settings.
// One row per user — upserted on change, never duplicated.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const NotificationPreference = sequelize.define('NotificationPreference', {
  // userId is both PK and FK — one row per user, no surrogate key needed
  userId: {
    type:       DataTypes.INTEGER.UNSIGNED,
    primaryKey: true,
  },

  // Email notifications
  emailOrders: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: true,
  },
  emailMarketing: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: false,
  },
  emailQuotes: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: true,
  },
  emailProjects: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: true,
  },

  // SMS notifications
  smsOrders: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: false,
  },
  smsQuotes: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: false,
  },
  smsMarketing: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: false,
  },

}, {
  tableName:  'notification_preferences',
  timestamps: false, // no created_at/updated_at — just a settings row
})

export default NotificationPreference