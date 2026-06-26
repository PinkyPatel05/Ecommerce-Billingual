// backend/models/Profile.js
// Extended user information — one profile per user.
// Brand users also store website, industry, and company size here.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const Profile = sequelize.define('Profile', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // FK to User — set in associations (index.js)
  userId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    unique:    true, // one profile per user
  },

  phone: {
    type:      DataTypes.STRING(30),
    allowNull: true,
  },

  address: {
    type:      DataTypes.STRING(255),
    allowNull: true,
  },

  // Brand-specific fields (null for customer profiles)
  website: {
    type:      DataTypes.STRING(255),
    allowNull: true,
  },

  industry: {
    type:      DataTypes.STRING(100),
    allowNull: true,
  },

  companySize: {
    type:      DataTypes.STRING(50),
    allowNull: true,
  },

}, {
  tableName: 'profiles',
})

export default Profile