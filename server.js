require('dotenv').config();

const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 2989;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
    secret: process.env.SESSION_SECRET || 'klink-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    }
}));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Routes
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');
const shortenerRoutes = require('./routes/shortener');
const publicRoutes = require('./routes/public');
const analyticsRoutes = require('./routes/analytics');

app.use('/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/s', shortenerRoutes);
app.use('/u', publicRoutes);
app.use('/analytics', analyticsRoutes);

// Serve main app
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/links', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'links.html'));
});

app.get('/topics', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'topics.html'));
});

app.get('/page/:id', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'page.html'));
});

// Error handling
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Initialize database on first run
const db = require('./config/database');

// Check if tables exist, if not, run init
const tableCheck = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").get();
if (!tableCheck) {
    console.log('Database not initialized. Running init script...');
    require('./scripts/init-db');
}

app.listen(PORT, () => {
    console.log(`
    ╔═══════════════════════════════════════╗
    ║                                       ║
    ║   🔗 KLink Server Started!            ║
    ║                                       ║
    ║   Local:   http://localhost:${PORT}      ║
    ║                                       ║
    ╚═══════════════════════════════════════╝
    `);
});

module.exports = app;
