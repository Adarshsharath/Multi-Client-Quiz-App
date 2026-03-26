// server.js - Main Express + Socket.IO entry point
// Demonstrates: Client-server architecture, persistent TCP connections via WebSocket

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const quizRoutes = require('./routes/quiz');
const socketHandler = require('./socket/socketHandler');

// Connect to MongoDB
connectDB();

const app = express();
const httpServer = http.createServer(app);

// Attach Socket.IO to HTTP server (enables WebSocket upgrade)
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'], // Prefer WebSocket (TCP), fallback to polling
});

// ─── Middleware ───────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting (security)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, message: 'Too many requests, please try again later.' },
});
app.use('/api', limiter);

// ─── REST API Routes ──────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Quiz Platform API is running 🚀', timestamp: new Date() });
});

// ─── Socket.IO Event Handlers ─────────────────────────────
socketHandler(io);

// ─── Start Server ─────────────────────────────────────────
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Client URL: ${process.env.CLIENT_URL}`);
  console.log(`📡 WebSocket server ready for connections`);
});
