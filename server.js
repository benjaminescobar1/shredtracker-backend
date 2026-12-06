require('dotenv').config();

const session = require('express-session');
const express = require('express');
const cors = require('cors');
const path = require('path');
const MySQLStore = require('express-mysql-session')(session);
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Import routes
const exerciseRoutes = require('./routes/exerciseRoutes');
const userRoutes = require('./routes/userRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const workoutRoutes = require('./routes/workoutRoutes');
const weightRoutes = require('./routes/weightRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// Trust Heroku proxy
if (isProduction) {
  app.set('trust proxy', 1);
}

// Middleware
app.use(express.json());

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Persistent MySQL session storage
const sessionStore = new MySQLStore({
  createDatabaseTable: true,
  clearExpired: true,
  expiration: 24 * 60 * 60 * 1000
}, db);

// Session configuration
app.use(session({
  name: 'shredtracker.sid',
  secret: process.env.SESSION_SECRET,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// API routes
app.use('/api/exercises', exerciseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/session', sessionRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/weights', weightRoutes);
app.use('/api/dashboard', dashboardRoutes);

// API health-check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');

    res.status(200).json({
      status: 'ok',
      database: 'connected'
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      database: 'unavailable'
    });
  }
});

// Handle unknown API endpoints
app.use('/api', (req, res) => {
  res.status(404).json({
    message: 'API endpoint not found'
  });
});

// Serve React frontend in production
if (isProduction) {
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/{*splat}', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('ShredTracker API is running!');
  });
}

// Start server after session storage is ready
sessionStore.onReady()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`ShredTracker server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Session storage initialization failed:', error);
    process.exit(1);
  });