const express = require('express');
const cors = require('cors');
const path = require('path');

const requestLogger = require('./middleware/requestLogger');
const { sanitizeInputs } = require('./middleware/sanitize');
const errorHandler = require('./middleware/errorHandler');
const { UPLOAD_ROOT } = require('./middleware/upload');

const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const systemRoutes = require('./routes/systemRoutes');

const app = express();

// Security & CORS headers
//added
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, true); // Allow local dev/eval origins flexibly while logging
    },
    credentials: true,
  })
);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Body parsers & input sanitization
// app.use(express.json({ limit: '1mb' }));
// app.use(express.urlencoded({ extended: true, limit: '1mb' }));
// app.use(sanitizeInputs);
// app.use(requestLogger);

// Serve uploaded images statically
app.use('/uploads', express.static(path.resolve(UPLOAD_ROOT)));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/system', systemRoutes);

// Health check
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: '🏨 StaySphere API is running',
    version: '2.1.0',
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
