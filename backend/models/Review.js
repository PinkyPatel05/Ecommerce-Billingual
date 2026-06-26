// backend/models/Review.js
// Product reviews written by customers after receiving a delivered order.
// A unique index on (userId, productId) enforces one review per customer
// per product. Bilingual title/body supported. Verified flag is true when
// the review comes from a confirmed purchase.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const Review = sequelize.define('Review', {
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

  // FK → User — nullable to allow anonymous/seed reviews
  userId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },

  // FK → Order — the order that unlocked this review
  orderId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },

  // Display name (pre-filled from user.name but editable)
  author: {
    type:      DataTypes.STRING(120),
    allowNull: false,
  },

  // 1–5 star rating
  rating: {
    type:      DataTypes.TINYINT.UNSIGNED,
    allowNull: false,
    validate:  { min: 1, max: 5 },
  },

  // Bilingual title
  title:   { type: DataTypes.STRING(150), allowNull: true },
  titleEs: { type: DataTypes.STRING(150), allowNull: true },

  // Bilingual review body
  body:   { type: DataTypes.TEXT, allowNull: false },
  bodyEs: { type: DataTypes.TEXT, allowNull: true  },

  // True when the review comes from a verified purchase
  verified: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: false,
  },

}, {
  tableName: 'reviews',
  indexes: [
    // One review per user per product
    { unique: true, fields: ['user_id', 'product_id'], where: { user_id: { [Symbol.for('ne')]: null } } },
    { fields: ['product_id'] },
    { fields: ['user_id']    },
  ],
})

export default Review