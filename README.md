# Linces'CKF — Premium Silk E-Commerce Platform

# Linces'CKF
 
A full-stack, bilingual e-commerce platform for a premium silk garment brand — combining a direct-to-consumer storefront with a B2B manufacturing portal, real-time chat, Stripe payments, and a complete admin panel.
 
---
 
## Business Lines
 
| | Business Line | Description |
|---|---|---|
| 🛍️ | **Direct-to-Consumer (D2C)** | Exclusive silk garments sold directly to customers via an online catalog, cart, and Stripe checkout |
| 🏭 | **B2B Manufacturing** | Custom silk production for fashion brands — quote requests, project tracking, and order management |

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Prerequisites](#prerequisites)
4. [Installation](#installation)
5. [Environment Variables](#environment-variables)
6. [Database Setup](#database-setup)
7. [Running the App](#running-the-app)
8. [Demo Credentials](#demo-credentials)
9. [API Reference](#api-reference)
10. [Frontend Pages & Routes](#frontend-pages--routes)
11. [Role-Based Access](#role-based-access)
12. [Features](#features)
13. [Stripe Integration](#stripe-integration)
14. [Email / SMTP Setup](#email--smtp-setup)
15. [Real-Time Chat (Socket.io)](#real-time-chat-socketio)
16. [Image Upload (Cloudinary)](#image-upload-cloudinary)
17. [Bilingual Support](#bilingual-support)

---

## Tech Stack

### Backend

| Layer | Technology |
|---|---|
| Runtime | Node.js ≥ 18 |
| Framework | Express.js |
| Database | MySQL 8 + Sequelize ORM |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Payments | Stripe (card-only, test mode) |
| Real-time | Socket.io |
| Email | Nodemailer (SMTP) |
| Image storage | Cloudinary + Multer |
| Translation preview | @vitalets/google-translate-api |

### Frontend

| Layer | Technology |
|---|---|
| Framework | React 19 + Vite |
| Routing | React Router DOM v7 |
| Styling | Tailwind CSS v4 |
| i18n | react-i18next |
| HTTP | Axios |
| Payments | @stripe/react-stripe-js + @stripe/stripe-js |
| Real-time | socket.io-client |
| Icons | Lucide React |

---

## Project Structure

```
linces-ckf/
│
├── backend/
│   ├── server.js                    # Entry — Express + Socket.io
│   ├── .env                         # Secrets (never commit)
│   ├── package.json
│   │
│   ├── config/
│   │   └── db.js                    # Sequelize instance
│   │
│   ├── models/
│   │   ├── index.js                 # All associations
│   │   ├── User.js
│   │   ├── Profile.js
│   │   ├── NotificationPreference.js
│   │   ├── Category.js
│   │   ├── Product.js               # price in cents, colors JSON, sizes JSON
│   │   ├── ProductTranslation.js
│   │   ├── Order.js                 # stripePaymentIntentId, paymentStatus
│   │   ├── OrderItem.js             # priceAtPurchase in cents
│   │   ├── Review.js
│   │   ├── Quote.js
│   │   ├── Conversation.js          # one per user <-> admin
│   │   ├── Message.js
│   │   └── ContactMessage.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── productController.js     # CRUD + Cloudinary upload
│   │   ├── orderController.js       # Stripe PaymentIntent + emails
│   │   ├── reviewController.js
│   │   ├── quoteController.js       # B2B quotes + emails
│   │   ├── chatController.js        # Conversations + Socket.io emit
│   │   ├── contactController.js     # Contact form + inline reply email
│   │   └── userController.js        # Profile + notification prefs
│   │
│   ├── routes/
│   │   ├── auth.js        → /api/auth
│   │   ├── products.js    → /api/products
│   │   ├── orders.js      → /api/orders
│   │   ├── reviews.js     → /api/reviews
│   │   ├── quotes.js      → /api/quotes
│   │   ├── chat.js        → /api/chat
│   │   ├── contact.js     → /api/contact
│   │   └── users.js       → /api/users
│   │
│   ├── middleware/
│   │   ├── auth.js        # protect() + restrictTo()
│   │   └── upload.js      # Multer — main image + per-color images
│   │
│   └── utils/
│       ├── jwt.js
│       ├── cloudinary.js
│       ├── email.js       # 4 branded HTML email templates
│       ├── translate.js
│       └── seed.js        # Demo users + categories (safe on every boot)
│
└── frontend/
    ├── .env.local                   # VITE_API_URL, VITE_STRIPE_PUBLISHABLE_KEY
    ├── vite.config.js
    └── src/
        ├── App.jsx                  # All routes + layout wrappers
        ├── api/                     # Axios wrappers (one file per resource)
        ├── contexts/
        │   └── CartContext.jsx      # Composite key cart, localStorage persist
        ├── hooks/
        │   └── useAuth.js
        ├── components/layout/
        │   ├── Layout.jsx           # Public nav + footer
        │   ├── CustomerLayout.jsx   # Sidebar — customer
        │   ├── BrandLayout.jsx      # Sidebar — brand
        │   ├── AdminLayout.jsx      # Sidebar — admin
        │   ├── Navigation.jsx
        │   └── ProtectedRoute.jsx
        ├── pages/
        │   ├── HomePage.jsx
        │   ├── CatalogPage.jsx      # Pagination 6/page + category filter
        │   ├── ProductDetailPage.jsx
        │   ├── CartPage.jsx
        │   ├── CheckoutPage.jsx     # Stripe CardElement (card-only)
        │   ├── OrderSuccessPage.jsx
        │   ├── CustomerDashboardPage.jsx
        │   ├── CustomerChatPage.jsx
        │   ├── AccountSettingsPage.jsx
        │   ├── BrandDashboardPage.jsx
        │   ├── BrandQuotePage.jsx
        │   ├── BrandChatPage.jsx
        │   ├── ContactPage.jsx
        │   ├── AuthPage.jsx
        │   ├── NotFoundPage.jsx
        │   └── admin/
        │       ├── AdminDashboardPage.jsx       # Quotes (6/page)
        │       ├── AdminProductsPage.jsx
        │       ├── AdminOrdersPage.jsx
        │       ├── AdminChatPage.jsx
        │       └── AdminContactMessagesPage.jsx # Messages + reply modal (6/page)
        └── i18n/
            ├── i18n.jsx
            └── locales/
                ├── en.json
                └── es.json
```

---

## Prerequisites

| Tool | Minimum version |
|---|---|
| Node.js | 18.x |
| npm | 9.x |
| MySQL | 8.0 |
| Git | any |
| Stripe CLI *(optional)* | latest |

---

## Installation

### 1. Clone

```bash
git clone https://github.com/your-org/linces-ckf.git
cd linces-ckf
```

### 2. Backend

```bash
cd backend
npm install
```

### 3. Frontend

```bash
cd frontend
npm install
```

---

## Environment Variables

### `backend/.env`

```env
# Server
PORT=5000
NODE_ENV=development

# MySQL
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=lincesckf

# JWT
JWT_SECRET=change_this_to_a_random_64_char_string_in_production
JWT_EXPIRES_IN=7d

# CORS — must match your frontend URL exactly
CLIENT_ORIGIN=http://localhost:5173

# Cloudinary — https://console.cloudinary.com
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Stripe — https://dashboard.stripe.com/apikeys (use TEST keys in dev)
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Email / SMTP (Gmail example — see Email Setup section below)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@gmail.com
SMTP_PASS=your_16_char_app_password
```

### `frontend/.env.local`

```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

> **Never commit `.env` or `.env.local` to version control.**

---

## Database Setup

### Create the database

```sql
CREATE DATABASE IF NOT EXISTS lincesckf;
USE lincesckf;
```

### Auto-sync (development)

The server automatically runs `sequelize.sync({ alter: true })` on startup.  
Just create the database above and start the server — all tables are created automatically.

---

## Running the App

### Development

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# API: http://localhost:5000
# Socket.io on same port
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# App: http://localhost:5173
```

---

## Demo Credentials

| Role | Email | Password | Landing page |
|---|---|---|---|
| Customer | `customer@example.com` | `demo123` | `/customer` |
| Brand | `brand@example.com` | `demo123` | `/brand` |
| Admin | `admin@linces.com` | `admin123` | `/admin` |

---

## API Reference

Base URL: `http://localhost:5000/api`

### Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | Public | Create account (`role: customer | brand`) |
| POST | `/login` | Public | Returns `{ token, user }` |
| GET | `/me` | Bearer | Current user |

### Products — `/api/products`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Bearer | All active products |
| GET | `/:id` | Bearer | Single product |
| GET | `/categories` | Bearer | All categories |
| POST | `/` | Admin | Create (multipart/form-data) |
| PUT | `/:id` | Admin | Update (multipart/form-data) |
| DELETE | `/:id` | Admin | Soft delete |
| POST | `/translate-preview` | Admin | Auto-translate to Spanish |

> **Prices:** stored and returned in **cents**. `priceUsd` = pre-divided convenience field.

### Orders — `/api/orders`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/payment-intent` | Customer | Create Stripe PaymentIntent → `clientSecret` |
| POST | `/` | Customer | Create order (after payment confirmed) |
| GET | `/` | Customer/Admin | Own orders / all orders |
| GET | `/:id` | Customer/Admin | Single order with items |
| PATCH | `/:id/status` | Admin | Update status (triggers email if pref enabled) |
| DELETE | `/:id` | Admin | Cancel order |

**Stripe flow:**
1. `POST /payment-intent` → `clientSecret`
2. `stripe.confirmCardPayment(clientSecret, { payment_method })` in browser
3. On success → `POST /orders` with `stripePaymentIntentId`
4. Backend verifies with `stripe.paymentIntents.retrieve()` → creates DB row

### Reviews — `/api/reviews`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/?productId=x` | Public | Product reviews (real users only) |
| GET | `/can-review/:productId` | Customer | Check eligibility |
| POST | `/` | Customer | Submit review (delivered order required) |
| DELETE | `/:id` | Customer/Admin | Delete |

### Quotes — `/api/quotes`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/` | Brand/Admin | Own / all quotes |
| GET | `/:id` | Brand/Admin | Single quote |
| POST | `/` | Brand/Customer | Submit quote |
| PATCH | `/:id` | Admin/Brand | Update status + reply |

### Chat — `/api/chat`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/conversations` | Bearer | Admin: all. User: own |
| POST | `/conversations` | Customer/Brand | Get or create conversation |
| GET | `/conversations/:id/messages` | Bearer | Load + mark read |
| POST | `/conversations/:id/messages` | Bearer | Send (emits `new_message`) |

> Admins **cannot** create personal conversations — they use `AdminChatPage`.

### Contact — `/api/contact`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | Public | Submit form → saves to DB |
| GET | `/` | Admin | All messages |
| PATCH | `/:id` | Admin | Update status |
| POST | `/:id/reply` | Admin | Send reply email + save to DB |
| DELETE | `/:id` | Admin | Delete |

### Users — `/api/users`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/me` | Bearer | Profile + notification prefs |
| PATCH | `/me` | Bearer | Update profile / password |
| PATCH | `/me/notifications` | Bearer | Save email pref flags |
| GET | `/` | Admin | All users |

---

## Frontend Pages & Routes

### Public

| Route | Page |
|---|---|
| `/` | Home |
| `/about` | About |
| `/services` | B2B Services |
| `/contact` | Contact form (saves to DB) |
| `/auth` | Sign in / Register |
| `/order-success` | Post-checkout confirmation |

### Customer (sidebar layout — `/customer*`, `/catalog*`, `/cart`, `/checkout`, `/settings`)

| Route | Page |
|---|---|
| `/catalog` | Product grid — 6/page pagination, category/sort/search |
| `/catalog/:id` | Product detail — variants, reviews, size guide |
| `/cart` | Cart review → Proceed to Payment |
| `/checkout` | Stripe card — 2-step: shipping → card |
| `/customer` | Order dashboard with status filters |
| `/customer/chat` | Real-time chat with admin |
| `/settings` | Profile + notification preferences |

### Brand (sidebar layout — `/brand*`)

| Route | Page |
|---|---|
| `/brand` | Dashboard — quotes + stats |
| `/brand/quote` | Submit quote request |
| `/brand/chat` | Real-time chat with admin |
| `/brand/settings` | Profile + notification preferences |

### Admin (sidebar layout — `/admin*`)

| Route | Page |
|---|---|
| `/admin` | Quote requests — 6/page |
| `/admin/products` | Product CRUD + image upload |
| `/admin/orders` | Order list + status update |
| `/admin/chat` | Chat with customers and brands |
| `/admin/messages` | Contact messages — reply modal — 6/page |

---

## Role-Based Access

```
Public visitor  → Home, About, Services, Contact, Auth
Customer        → Catalog, Cart, Checkout, Dashboard, Chat, Settings
Brand           → Brand Dashboard, Quote, Chat, Brand Settings
Admin           → All admin pages
```

Enforced via `ProtectedRoute` in `App.jsx`. Roles: `customer | brand | admin`.

---

## Features

### Bilingual (EN / ES)
- Language toggle in every layout
- 25 translation key groups in `locales/en/` and `locales/es/`
- Stripe `<Elements>` passes `locale` for localised card field labels

### Shopping Cart
- `localStorage` persistence as `linces_cart`
- Composite key `${id}-${color}-${size}` — different variants = separate items
- Cart badge in sidebar
- `CartPage` → review only → `CheckoutPage` for payment

### Checkout (Stripe)
- `CardElement` only — no Bank, no Cash App, no wallets
- Country restricted to USA + Spain
- 2-step: shipping form → card entry
- `priceAtPurchase` stored in cents
- Navigates to `/order-success` after payment **and** DB order creation both succeed

### Email Notifications (conditional)
| Email | Triggered by | Preference checked |
|---|---|---|
| Order confirmation | Customer places order | `emailOrders` |
| Order status update | Admin changes status | `emailOrders` |
| Quote update | Admin replies to quote | `emailQuotes` |
| Contact reply | Admin sends inline reply | Always |

If SMTP unconfigured → silently skipped, never crashes.

### Real-Time Chat
- One conversation per user ↔ admin
- Socket.io rooms: `conv_${id}`
- Unread badge (red circle) in all sidebars
- Auto-scroll to latest message
- Single source of truth: only Socket.io `new_message` appends messages (no duplication)

### Product Management (Admin)
- Cloudinary: main + up to 20 per-color images
- 42 color presets + custom hex picker
- Size toggles: XS/S/M/L/XL/XXL/One Size
- Admin rating (1–5 stars)
- Google Translate preview for Spanish fields

### Pagination
| Page | Per page |
|---|---|
| Catalog | 6 |
| Admin Quote Requests | 6 |
| Admin Contact Messages | 6 |
| Customer Dashboard | 5 |
| Brand Dashboard | 6 |

---

## Stripe Integration

### Keys
- **Test:** [dashboard.stripe.com/test/apikeys](https://dashboard.stripe.com/test/apikeys)
- Backend: `sk_test_...` → `STRIPE_SECRET_KEY`
- Frontend: `pk_test_...` → `VITE_STRIPE_PUBLISHABLE_KEY`

### Test card numbers

| Scenario | Number | CVC | Expiry |
|---|---|---|---|
| Visa success | `4242 4242 4242 4242` | Any 3 digits | Any future date |
| Declined | `4000 0000 0000 0002` | Any | Any |
| 3D Secure | `4000 0025 0000 3155` | Any | Any |

---

## Email / SMTP Setup

### Gmail (recommended for development)

1. Enable **2-Step Verification** on your Google account
2. Go to **Google Account → Security → App Passwords**
3. Generate a password for "Mail"
4. Use the 16-char password as `SMTP_PASS`

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=you@gmail.com
SMTP_PASS=abcdefghijklmnop
```

### Other providers

| Provider | Host | Port |
|---|---|---|
| Outlook / Hotmail | `smtp.office365.com` | `587` |
| SendGrid | `smtp.sendgrid.net` | `587` |
| Mailgun | `smtp.mailgun.org` | `587` |

---

## Real-Time Chat (Socket.io)

### Events

| Event | Direction | Data |
|---|---|---|
| `join_conversation` | Client → Server | `convId` (number) |
| `leave_conversation` | Client → Server | `convId` |
| `new_message` | Server → Client | `{ id, conversationId, senderId, senderRole, message, createdAt }` |

### Unread badge logic
- **Customer/Brand sidebar:** increments when admin sends a message and user is **not** on the chat page. Resets to 0 on navigation to chat.
- **Admin sidebar:** polls `GET /api/chat/conversations` every 15s, sums all `unreadCount` values. Resets on navigation to `/admin/chat`.
- **Backend:** marks messages as read when `GET /conversations/:id/messages` is called.

---

## Image Upload (Cloudinary)

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=abcdef...
```

Multer field names:
- `image` — main product image
- `colorImage_0` through `colorImage_19` — per-color images

---

## Bilingual Support

Translation files:
```
src/locales/en/translation.json   ← English
src/locales/es/translation.json   ← Spanish
```

Usage in components:
```jsx
const { t, i18n } = useTranslation()
const lang = i18n.language  // 'en' | 'es'

t('catalog.pageTitle', 'Our Silk Collection')
```

Language toggle persists via `localStorage` through react-i18next's `languageDetector`.

### Adding new translations
1. Add key to `en/translation.json`
2. Add Spanish equivalent to `es/translation.json`
3. Use `t('section.key', 'Fallback text')` in your JSX

---

---

*Linces'CKF · Premium Silk Garments & Manufacturing Services*