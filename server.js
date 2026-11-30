
require('dotenv').config();
const session = require('express-session');

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes
const exerciseRoutes = require('./routes/exerciseRoutes');
const userRoutes = require('./routes/userRoutes');
const sessionRoutes = require('./routes/sessionRoutes');
const workoutRoutes = require('./routes/workoutRoutes');
const weightRoutes = require('./routes/weightRoutes');

// Allow the server to receive JSON data
app.use(express.json());

// Allow frontend requests and session cookies
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(session({
  name: 'shredtracker.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Register API routes
app.use('/api/exercises', exerciseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/session', sessionRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/weights', weightRoutes);

// Test route
app.get('/', (req, res) => {
    res.send('ShredTracker API is running!');
});

// Start the server
app.listen(PORT, () => {
    console.log(`ShredTracker server running on port ${PORT}`);
});
