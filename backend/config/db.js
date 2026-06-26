// backend/config/db.js
// Centralised Sequelize instance.
// All models import `sequelize` from here — never create a second connection.

import { Sequelize } from 'sequelize'
import dotenv from 'dotenv'

dotenv.config()

const sequelize = new Sequelize(
  process.env.DB_NAME,      // database name
  process.env.DB_USER,      // username
  process.env.DB_PASSWORD,  // password
  {
    host:    process.env.DB_HOST || 'localhost',
    port:    parseInt(process.env.DB_PORT) || 3306,
    dialect: 'mysql',

    // Connection pool — safe defaults for a small production app
    pool: {
      max:     10,   // maximum number of connections
      min:     0,    // minimum connections kept alive
      acquire: 30000, // ms to wait before throwing a "connection not acquired" error
      idle:    10000, // ms a connection can sit idle before being released
    },

    // Only log SQL in development — keeps production logs clean
    logging: process.env.NODE_ENV === 'development' ? console.log : false,

    define: {
      // Use snake_case column names in DB (createdAt → created_at)
      underscored:  true,
      // Automatically add createdAt / updatedAt to every model
      timestamps:   true,
      // Never hard-delete — soft deletes kept as option per model
      paranoid:     false,
    },
  }
)

export default sequelize