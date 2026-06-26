// backend/models/OrderItem.js
// Individual line item within an order.
// priceAtPurchase is a snapshot of the product's price at checkout —
// independent of future price changes. selectedSize and selectedColor
// are the variant the customer chose.

import { DataTypes } from 'sequelize'
import sequelize from '../config/db.js'

const OrderItem = sequelize.define('OrderItem', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },

  // FK → Order (set in associations)
  orderId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },

  // FK → Product (set in associations)
  productId: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },

  quantity: {
    type:         DataTypes.SMALLINT.UNSIGNED,
    allowNull:    false,
    defaultValue: 1,
    validate:     { min: 1 },
  },

  // Snapshot unit price in USD at the time of purchase
  priceAtPurchase: {
    type:      DataTypes.DECIMAL(10, 2),
    allowNull: false,
    comment:   'Unit price in USD at order time',
  },

  // Variants chosen by the customer
  selectedSize: {
    type:         DataTypes.STRING(10),
    allowNull:    true,
    defaultValue: null,
  },

  selectedColor: {
    type:         DataTypes.STRING(50),
    allowNull:    true,
    defaultValue: null,
  },

}, {
  tableName:  'order_items',
  timestamps: false, // created with the order, never updated
  indexes: [
    { fields: ['order_id'] },
    { fields: ['product_id'] },
  ],
})

export default OrderItem