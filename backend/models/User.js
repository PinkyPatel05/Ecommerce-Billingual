// backend/models/User.js
// Core user table shared by customers, brand partners, and admins.
// Password is stored as a bcrypt hash — never plain text.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const User = sequelize.define('User', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  name: {
    type:      DataTypes.STRING(120),
    allowNull: false,
    validate:  { notEmpty: true, len: [1, 120] },
  },

  email: {
    type:      DataTypes.STRING(255),
    allowNull: false,
    unique:    true,
    validate:  { isEmail: true },
  },

  // Always store a bcrypt hash, never the raw password
  password: {
    type:      DataTypes.STRING(255),
    allowNull: false,
  },

  role: {
    type:         DataTypes.ENUM('customer', 'brand', 'admin'),
    allowNull:    false,
    defaultValue: 'customer',
  },

}, {
  tableName: 'users',
  // Sequelize adds created_at + updated_at automatically (underscored: true in db.js)
})

export default User