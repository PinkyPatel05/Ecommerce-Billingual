// backend/models/index.js
// Single entry point for all Sequelize models.
// Imports every model, defines all associations, then exports everything
// so the rest of the app only ever needs: import { User, Product, ... } from './models/index.js'

import sequelize from '../config/db.js'

// ── Model imports ─────────────────────────────────────────────────────────────
import User                   from './User.js'
import Profile                from './Profile.js'
import NotificationPreference from './NotificationPreference.js'
import Category               from './Category.js'
import Product                from './Product.js'
import ProductTranslation     from './ProductTranslation.js'
import Order                  from './Order.js'
import OrderItem              from './OrderItem.js'
import Review                 from './Review.js'
import Quote                  from './Quote.js'
import Conversation           from './Conversation.js'
import Message                from './Message.js'
import ContactMessage         from './ContactMessage.js'

// =============================================================================
// ASSOCIATIONS
// =============================================================================
// Convention used throughout:
//   hasOne / hasMany  → defined on the "parent" (the table that owns nothing)
//   belongsTo        → defined on the "child" (the table that holds the FK)
//   as               → alias used when eager-loading with include: [{ model, as }]
// =============================================================================

// ── User ↔ Profile (1:1) ─────────────────────────────────────────────────────
// Each user has exactly one extended profile.
User.hasOne(Profile, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'profile',
  onDelete:   'CASCADE',
})
Profile.belongsTo(User, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'user',
})

// ── User ↔ NotificationPreference (1:1) ──────────────────────────────────────
User.hasOne(NotificationPreference, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'notificationPreferences',
  onDelete:   'CASCADE',
})
NotificationPreference.belongsTo(User, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'user',
})

// ── Category ↔ Product (1:M) ──────────────────────────────────────────────────
// A category can have many products; a product belongs to one category.
Category.hasMany(Product, {
  foreignKey: { name: 'categoryId', allowNull: false },
  as:         'products',
})
Product.belongsTo(Category, {
  foreignKey: { name: 'categoryId', allowNull: false },
  as:         'category',
})

// ── Product ↔ ProductTranslation (1:M) ───────────────────────────────────────
// Each product has multiple translations (one per language).
Product.hasMany(ProductTranslation, {
  foreignKey: { name: 'productId', allowNull: false },
  as:         'translations',
  onDelete:   'CASCADE',
})
ProductTranslation.belongsTo(Product, {
  foreignKey: { name: 'productId', allowNull: false },
  as:         'product',
})

// ── User (admin) → Product (createdBy) ───────────────────────────────────────
// Tracks which admin added/last updated the product.
User.hasMany(Product, {
  foreignKey: { name: 'createdBy', allowNull: true },
  as:         'createdProducts',
})
Product.belongsTo(User, {
  foreignKey: { name: 'createdBy', allowNull: true },
  as:         'creator',
})

// ── User ↔ Order (1:M) ───────────────────────────────────────────────────────
// A customer can have many orders.
User.hasMany(Order, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'orders',
  onDelete:   'RESTRICT', // don't delete orders when a user is deleted
})
Order.belongsTo(User, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'customer',
})

// ── Order ↔ OrderItem (1:M) ──────────────────────────────────────────────────
// An order contains multiple line items.
Order.hasMany(OrderItem, {
  foreignKey: { name: 'orderId', allowNull: false },
  as:         'items',
  onDelete:   'CASCADE',
})
OrderItem.belongsTo(Order, {
  foreignKey: { name: 'orderId', allowNull: false },
  as:         'order',
})

// ── Product ↔ OrderItem (1:M) ─────────────────────────────────────────────────
// A product can appear in many order line items (RESTRICT so history is preserved).
Product.hasMany(OrderItem, {
  foreignKey: { name: 'productId', allowNull: false },
  as:         'orderItems',
  onDelete:   'RESTRICT',
})
OrderItem.belongsTo(Product, {
  foreignKey: { name: 'productId', allowNull: false },
  as:         'product',
})

// ── Product ↔ Review (1:M) ───────────────────────────────────────────────────
// A product can have many reviews.
Product.hasMany(Review, {
  foreignKey: { name: 'productId', allowNull: false },
  as:         'reviews',
  onDelete:   'CASCADE',
})
Review.belongsTo(Product, {
  foreignKey: { name: 'productId', allowNull: false },
  as:         'product',
})

// ── User ↔ Review (1:M) ──────────────────────────────────────────────────────
// A user can write reviews (nullable — anonymous reviews have no user).
User.hasMany(Review, {
  foreignKey: { name: 'userId', allowNull: true },
  as:         'reviews',
  onDelete:   'SET NULL',
})
Review.belongsTo(User, {
  foreignKey: { name: 'userId', allowNull: true },
  as:         'reviewer',
})

// ── Order ↔ Review (1:M) ─────────────────────────────────────────────────────
// Review can reference the order that unlocked it (nullable).
Order.hasMany(Review, {
  foreignKey: { name: 'orderId', allowNull: true },
  as:         'reviews',
  onDelete:   'SET NULL',
})
Review.belongsTo(Order, {
  foreignKey: { name: 'orderId', allowNull: true },
  as:         'order',
})

// ── User ↔ Quote (1:M) ───────────────────────────────────────────────────────
// Brand users can submit multiple quote / service inquiries.
User.hasMany(Quote, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'quotes',
  onDelete:   'CASCADE',
})
Quote.belongsTo(User, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'brandUser',
})

// ── User ↔ Conversation (as participant / as admin) ───────────────────────────
// Each conversation has one non-admin participant (userId) and one admin (adminId).
// Two separate aliases keep eager-loading queries unambiguous.
User.hasMany(Conversation, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'conversations',
  onDelete:   'CASCADE',
})
Conversation.belongsTo(User, {
  foreignKey: { name: 'userId', allowNull: false },
  as:         'participant',
})

User.hasMany(Conversation, {
  foreignKey: { name: 'adminId', allowNull: true },
  as:         'adminConversations',
  onDelete:   'SET NULL',
})
Conversation.belongsTo(User, {
  foreignKey: { name: 'adminId', allowNull: true },
  as:         'admin',
})

// ── Conversation ↔ Message (1:M) ─────────────────────────────────────────────
// A conversation thread contains many messages.
Conversation.hasMany(Message, {
  foreignKey: { name: 'conversationId', allowNull: false },
  as:         'messages',
  onDelete:   'CASCADE',
})
Message.belongsTo(Conversation, {
  foreignKey: { name: 'conversationId', allowNull: false },
  as:         'conversation',
})

// ── User ↔ Message (1:M, sender) ─────────────────────────────────────────────
// Every message has one sender.
User.hasMany(Message, {
  foreignKey: { name: 'senderId', allowNull: false },
  as:         'sentMessages',
  onDelete:   'RESTRICT',
})
Message.belongsTo(User, {
  foreignKey: { name: 'senderId', allowNull: false },
  as:         'sender',
})

// =============================================================================
// EXPORTS
// Export sequelize instance + every model so callers can do:
//   import { sequelize, User, Product } from './models/index.js'
// =============================================================================
export {
  sequelize,
  User,
  Profile,
  NotificationPreference,
  Category,
  Product,
  ProductTranslation,
  Order,
  OrderItem,
  Review,
  Quote,
  Conversation,
  Message,
  ContactMessage,
}