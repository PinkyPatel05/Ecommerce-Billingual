// backend/utils/seed.js
// Seeds essential reference data on every server start.
// Uses findOrCreate — safe to call repeatedly, never creates duplicates.
//
// Called automatically from server.js after sequelize.sync() completes.
// Can also be run standalone:  node utils/seed.js

import bcrypt from "bcryptjs";
import {
  Category,
  User,
  Profile,
  NotificationPreference,
} from "../models/index.js";

// ── Seed data ─────────────────────────────────────────────────────────────────

const CATEGORIES = [
  { name: "Blouses", nameEs: "Blusas", description: "Silk blouses and tops." },
  {
    name: "Dresses",
    nameEs: "Vestidos",
    description: "Silk dresses and gowns.",
  },
  {
    name: "Scarves",
    nameEs: "Pañuelos",
    description: "Silk scarves and wraps.",
  },
  { name: "Shirts", nameEs: "Camisas", description: "Silk shirts." },
  { name: "Robes", nameEs: "Batas", description: "Silk robes and loungewear." },
  { name: "Tops", nameEs: "Tops", description: "Silk tops." },
  {
    name: "Pants",
    nameEs: "Pantalones",
    description: "Silk trousers and pants.",
  },
];

const USERS = [
  {
    name: `${process.env.CUSTOMER_NAME}`,
    email: `${process.env.CUSTOMER_EMAIL}`,
    password: `${process.env.CUSTOMER_PASSWORD}`,
    role: `${process.env.CUSTOMER_ROLE}`,
  },
  {
    name: `${process.env.BRAND_NAME}`,
    email: `${process.env.BRAND_EMAIL}`,
    password: `${process.env.BRAND_PASSWORD}`,
    role: `${process.env.BRAND_ROLE}`,
  },
  {
    name: `${process.env.ADMIN_NAME}`,
    email: `${process.env.ADMIN_EMAIL}`,
    password: `${process.env.ADMIN_PASSWORD}`,
    role: `${process.env.ADMIN_ROLE}`,
  },
];

// ── Seed function (exported — called from server.js) ──────────────────────────
export default async function seed() {
  try {
    // ── Categories ────────────────────────────────────────────────────────────
    for (const cat of CATEGORIES) {
      const [, created] = await Category.findOrCreate({
        where: { name: cat.name },
        defaults: cat,
      });
      if (created)
        console.log(`  🌱 Category created: ${cat.name} / ${cat.nameEs}`);
    }

    // ── Users + Profiles + Notification Preferences ───────────────────────────
    for (const u of USERS) {
      const [user, created] = await User.findOrCreate({
        where: { email: u.email },
        defaults: {
          name: u.name,
          email: u.email,
          password: await bcrypt.hash(u.password, 12),
          role: u.role,
        },
      });

      if (created) {
        await Profile.findOrCreate({
          where: { userId: user.id },
          defaults: { userId: user.id },
        });
        await NotificationPreference.findOrCreate({
          where: { userId: user.id },
          defaults: { userId: user.id },
        });
        console.log(`  🌱 User created: ${user.email} (${user.role})`);
      }
    }

    console.log("✅ Seed complete.");
  } catch (err) {
    // Log but never crash the server — seed failure is non-fatal
    console.error("⚠️  Seed error (non-fatal):", err.message);
  }
}
