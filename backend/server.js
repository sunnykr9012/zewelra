
require('dotenv').config();
require('express-async-errors');

const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const routes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimiter');

const requiredEnv = ['MONGO_URI', 'JWT_SECRET'];
const missing = requiredEnv.filter((key) => !process.env[key]);

if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Allowed frontend origins
const configuredOrigins = (
  process.env.CLIENT_URL ||
  (process.env.NODE_ENV === 'production'
    ? ''
    : 'http://localhost:5173')
)
  .split(',')
  .map((value) => value.trim().replace(/\/$/, ''))
  .filter(Boolean);

if (
  process.env.NODE_ENV === 'production' &&
  configuredOrigins.length === 0
) {
  console.error('CLIENT_URL is required in production.');
  process.exit(1);
}

// CORS configuration
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true);

    const cleanOrigin = origin.replace(/\/$/, '');

    if (configuredOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }

    return callback(
      new Error(`CORS blocked for origin: ${origin}`)
    );
  },

  credentials: true,

  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS',
  ],

  allowedHeaders: [
    'Content-Type',
    'Authorization',
  ],

  exposedHeaders: [
    'RateLimit',
    'RateLimit-Policy',
    'Retry-After',
  ],
}));

// General API rate limiting
// Applied before parsing request bodies
app.use('/api', apiLimiter);

// Request body limits
app.use(express.json({ limit: '2mb' }));

app.use(express.urlencoded({
  extended: true,
  limit: '2mb',
}));

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Zewelra API is running',
    health: '/api/health',
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'zewelra-backend',
    databaseReady:
      require('mongoose').connection.readyState === 1,
    googleConfigured:
      Boolean(process.env.GOOGLE_CLIENT_ID),
    environment:
      process.env.NODE_ENV || 'development',
    time: new Date().toISOString(),
  });
});

// Static product images
app.use(
  '/uploads',
  (req, res, next) => {
    res.set(
      'Cache-Control',
      'public, max-age=31536000, immutable'
    );
    next();
  },
  express.static(path.join(__dirname, 'uploads'))
);

// API routes
app.use('/api', routes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);

  if (err.code === 11000) {
    const field = Object.keys(
      err.keyPattern || err.keyValue || {}
    )[0] || 'value';

    return res.status(409).json({
      success: false,
      message: `${field} is already registered`,
    });
  }

  if (err.name === 'ValidationError') {
    const message = Object.values(
      err.errors || {}
    ).map((e) => e.message).join(', ');

    return res.status(400).json({
      success: false,
      message: message || 'Validation failed',
    });
  }

  if (
    String(err.message || '').startsWith('CORS blocked')
  ) {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'Uploaded image is too large',
    });
  }

  const status = err.statusCode || 500;

  return res.status(status).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production' &&
      status === 500
        ? 'Internal server error'
        : (err.message || 'Internal server error'),
  });
});

// Start server
const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(
      `Zewelra Backend running on port ${PORT}`
    );

    if (process.env.NODE_ENV === 'production') {
      console.log(
        `Product image storage: ${process.env.IMAGE_STORAGE || 'gridfs'}`
      );
    }

    console.log(
      `Allowed frontend origins: ${configuredOrigins.join(', ')}`
    );

    console.log('API rate limiting enabled');
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
