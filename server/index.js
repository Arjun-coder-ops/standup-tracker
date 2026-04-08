/**
 * StandupTracker Server
 * --------------------
 * High-performance backend engine for real-time team collaboration.
 * Built with Node.js, Express, MongoDB, and Socket.io.
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Route Handlers
const authRoutes = require('./routes/auth');
const teamRoutes = require('./routes/teams');
const standupRoutes = require('./routes/standups');
const taskRoutes = require('./routes/tasks');
const analyticsRoutes = require('./routes/analytics');
const { initCronJobs } = require('./utils/cron');

const app = express();
const server = http.createServer(app);

// Initialize Socket.io with secure CORS
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});

// Global state / Context sharing
app.set('io', io);

// Global Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());

/**
 * Security: Rate Limiting
 * Applied to authentication routes to prevent brute-force attacks.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes window
  max: 20, // Limit each IP to 20 requests per window
  message: { error: 'Too many requests, please try again later.' },
});

/**
 * API Routing
 */
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/standups', standupRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health check endpoint for monitoring
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

/**
 * Real-time Collaboration (Socket.io)
 */
io.on('connection', (socket) => {
  socket.on('join-team', (teamId) => {
    socket.join(`team-${teamId}`);
  });
  socket.on('leave-team', (teamId) => {
    socket.leave(`team-${teamId}`);
  });
  socket.on('disconnect', () => {
    // Graceful disconnect logic here if needed
  });
});

/**
 * Database Connection & Server Initialization
 */
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected');
    
    // Initialize background services
    initCronJobs();
    
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`🚀 StandupTracker engine running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Critical Error: MongoDB connection failed:', err);
    process.exit(1);
  });
