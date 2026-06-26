// backend/models/Order.js
import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Order = sequelize.define(
  "Order",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    total: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      comment: "USD amount",
    },
    status: {
      type: DataTypes.ENUM(
        "placed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ),
      allowNull: false,
      defaultValue: "placed",
    },
    stripePaymentIntentId: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
    },
    paymentStatus: {
      type: DataTypes.ENUM("pending", "succeeded", "failed", "refunded"),
      allowNull: false,
      defaultValue: "pending",
    },
    shippingName: { type: DataTypes.STRING(120), allowNull: true },
    shippingEmail: { type: DataTypes.STRING(255), allowNull: true },
    shippingPhone: { type: DataTypes.STRING(30), allowNull: true },
    shippingAddress: { type: DataTypes.STRING(255), allowNull: true },
  },
  {
    tableName: "orders",
    indexes: [
      { fields: ["user_id"] },
      { fields: ["status"] },
      { fields: ["created_at"] },
      { fields: ["payment_status"] },
    ],
  },
);
export default Order;