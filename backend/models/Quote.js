// backend/models/Quote.js
// B2B custom order / service inquiry submitted by brand users.
// Admin can reply, update status, and track production progress.
// Maps to SERVICE_INQUIRIES in the frontend mock data.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const Quote = sequelize.define('Quote', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // FK → User (brand user who submitted — set in associations)
  userId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },

  // Full project description / brief
  description: {
    type:      DataTypes.TEXT,
    allowNull: false,
  },

  // Number of units requested
  quantity: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },

  // Target delivery date
  deadline: {
    type:      DataTypes.DATEONLY, // DATE without time component
    allowNull: true,
  },

  // Preferred fabric types (free text — e.g. "19mm charmeuse, sand wash")
  fabrics: {
    type:      DataTypes.STRING(255),
    allowNull: true,
  },

  // Full inquiry lifecycle including production stages
  status: {
    type:         DataTypes.ENUM('pending', 'in_review', 'approved', 'production', 'completed', 'rejected'),
    allowNull:    false,
    defaultValue: 'pending',
  },

  // Admin reply / notes visible to the brand user
  adminReply: {
    type:         DataTypes.TEXT,
    allowNull:    true,
    defaultValue: null,
  },

}, {
  tableName: 'quotes',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['status']  },
  ],
})

export default Quote