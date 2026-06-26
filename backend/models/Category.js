// backend/models/Category.js
// Product categories — bilingual (English + Spanish).
// Used by Product as a foreign key so filtering by category is efficient.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const Category = sequelize.define('Category', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // English category name
  name: {
    type:      DataTypes.STRING(80),
    allowNull: false,
    unique:    true,
  },

  // Spanish category name
  nameEs: {
    type:      DataTypes.STRING(80),
    allowNull: false,
  },

  description: {
    type:      DataTypes.TEXT,
    allowNull: true,
  },

}, {
  tableName:  'categories',
  timestamps: false, // categories don't need audit timestamps
})

export default Category