// backend/models/ProductTranslation.js
// Stores per-language name and description for each product.
// One row per (product, language) pair — enforced with a unique index.
// Supports: 'en' (English), 'es' (Spanish). Easy to extend for more languages.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const ProductTranslation = sequelize.define('ProductTranslation', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // FK → Product (set in associations)
  productId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },

  // ISO 639-1 language code
  language: {
    type:      DataTypes.ENUM('en', 'es'),
    allowNull: false,
  },

  name: {
    type:      DataTypes.STRING(150),
    allowNull: false,
  },

  description: {
    type:      DataTypes.TEXT,
    allowNull: true,
  },

}, {
  tableName:  'product_translations',
  timestamps: false, // translations are content, not time-sensitive
  indexes: [
    // One translation per language per product
    { unique: true, fields: ['product_id', 'language'] },
  ],
})

export default ProductTranslation