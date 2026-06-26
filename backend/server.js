// backend/server.js
import 'dotenv/config'
import express          from 'express'
import { createServer } from 'http'
import { Server }       from 'socket.io'
import cors             from 'cors'

// DB + seed
import { sequelize } from './models/index.js'
import seed          from './utils/seed.js'

// Routes — ALL imports at the top
import authRoutes    from './routes/auth.js'
import productRoutes from './routes/products.js'
import orderRoutes   from './routes/orders.js'
import reviewRoutes  from './routes/reviews.js'
import quoteRoutes   from './routes/quotes.js'
import chatRoutes    from './routes/chat.js'
import contactRoutes from './routes/contact.js'
import userRoutes    from './routes/users.js'

// ── App + HTTP server ─────────────────────────────────────────────────────────
const app        = express()
const httpServer = createServer(app)

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors({
  origin:      process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
}))

// ── Body parsers ──────────────────────────────────────────────────────────────
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
)

// ── API routes ────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders',   orderRoutes)
app.use('/api/reviews',  reviewRoutes)
app.use('/api/quotes',   quoteRoutes)
app.use('/api/chat',     chatRoutes)
app.use('/api/contact',  contactRoutes)
app.use('/api/users',    userRoutes)

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ message: 'Route not found' }))

// ── Global error handler ──────────────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err)
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
})

// ── Socket.io ─────────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', methods: ['GET','POST'] },
})
app.set('io', io)

io.on('connection', (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`)

  // User/brand joins their specific conversation room
  socket.on('join_conversation', (id) => {
    socket.join(`conv_${id}`)
    console.log(`  ↳ joined conv_${id}`)
  })
  socket.on('leave_conversation', (id) => socket.leave(`conv_${id}`))

  // Admin joins a shared room to receive all new-message notifications
  socket.on('join_admin_room', () => {
    socket.join('admin_room')
    console.log(`  ↳ joined admin_room`)
  })
  socket.on('leave_admin_room', () => socket.leave('admin_room'))

  socket.on('disconnect', () => console.log(`🔌 Socket disconnected: ${socket.id}`))
})

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT) || 5000

async function startServer() {
  try {
    await sequelize.authenticate()
    console.log('✅ MySQL connected')

    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' })
    console.log('✅ Tables synced')

    console.log('🌱 Seeding…')
    await seed()

    httpServer.listen(PORT, () => {
      console.log(`\n🚀 http://localhost:${PORT}`)
      console.log(`\nActive routes:`)
      console.log(`  /api/auth      register · login · me`)
      console.log(`  /api/products  catalog · admin CRUD`)
      console.log(`  /api/orders    orders · Stripe`)
      console.log(`  /api/reviews   customer reviews`)
      console.log(`  /api/quotes    B2B quotes`)
      console.log(`  /api/chat      conversations · messages · Socket.io`)
      console.log(`  /api/contact   contact form`)
      console.log(`  /api/users     profile · notifications\n`)
    })
  } catch (err) {
    console.error('❌ Failed to start:', err)
    process.exit(1)
  }
}

startServer()