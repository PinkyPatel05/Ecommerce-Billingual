// backend/models/Product.js
// Core product record.
//
// Colors stored as JSON array — each entry:
//   { name: 'Ivory', nameEs: 'Marfil', hex: '#F5F0E8', imageUrl: 'https://...' }
//   imageUrl is optional — when set, selecting this color swaps the gallery image.
//
// Sizes stored as JSON array of strings — e.g. ['XS','S','M','L','XL']
//
// adminRating — initial star rating (1–5) set by admin.
//   Shown on the product page when there are no customer reviews yet.
//   Once customer reviews exist, the live average takes over.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const Product = sequelize.define('Product', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  categoryId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },

  // Price in USD cents — e.g. $75.00 → 7500
  price: {
    type:      DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment:   'Price in USD',
  },

  stock: {
    type:         DataTypes.SMALLINT.UNSIGNED,
    allowNull:    false,
    defaultValue: 0,
  },

  // Primary/default product image (used when no color is selected)
  imageUrl: {
    type:      DataTypes.STRING(255),
    allowNull: true,
  },

  // JSON array of color variants — each: { name, nameEs, hex, imageUrl? }
  // imageUrl is the Cloudinary URL for that color's product photo.
  // When a customer selects a color that has an imageUrl, the gallery
  // switches to show that image.
  // Example: [{"name":"Ivory","nameEs":"Marfil","hex":"#F5F0E8","imageUrl":"https://..."}]
  colors: {
    type:         DataTypes.JSON,
    allowNull:    false,
    defaultValue: [],
    comment:      'Array of {name, nameEs, hex, imageUrl?}',
  },

  // JSON array of available size strings — e.g. ["XS","S","M","L","XL"]
  // Empty array means the product has no size variants (e.g. scarves)
  sizes: {
    type:         DataTypes.JSON,
    allowNull:    false,
    defaultValue: [],
    comment:      'Array of size strings',
  },

  // Admin-set initial rating shown before any customer reviews arrive.
  // Once customers review the product, the live average replaces this.
  adminRating: {
    type:         DataTypes.DECIMAL(2, 1),
    allowNull:    true,
    defaultValue: null,
    comment:      '1.0–5.0 — initial rating set by admin, shown when no reviews exist',
  },

  // Promotional tag
  tag: {
    type:         DataTypes.ENUM('new', 'bestseller', 'trending', ''),
    allowNull:    false,
    defaultValue: '',
  },

  // Visibility flag — soft delete / hide without destroying
  isActive: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: true,
  },

  // FK → User (admin who created the product)
  createdBy: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },

}, {
  tableName: 'products',
  indexes: [
    { fields: ['category_id'] },
    { fields: ['tag'] },
    { fields: ['is_active'] },
  ],
})

export default Product