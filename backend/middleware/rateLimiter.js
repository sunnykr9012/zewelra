
const { rateLimit } = require('express-rate-limit');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const createLimiter = ({
  windowMs,
  limit,
  message,
  ...options
}) => rateLimit({
  windowMs,
  limit,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  statusCode: 429,

  ...options,

  handler: (req, res) => {
    const resetTime = req.rateLimit?.resetTime;

    const retryAfter = resetTime
      ? Math.max(
          1,
          Math.ceil(
            (resetTime.getTime() - Date.now()) / 1000
          )
        )
      : Math.ceil(windowMs / 1000);

    res.setHeader('Retry-After', retryAfter);
    res.setHeader('Cache-Control', 'no-store');

    return res.status(429).json({
      success: false,
      code: 'RATE_LIMIT_EXCEEDED',
      message,
      retryAfter,
    });
  },
});

// General API protection
const apiLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 300,
  message: 'Too many requests. Please try again shortly.',
  skip: (req) =>
    req.method === 'OPTIONS' ||
    req.path === '/health' ||
    req.path.startsWith('/media/'),
});

// Password login protection
const loginLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 10,
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts. Please try again later.',
});

// Registration protection
const registerLimiter = createLimiter({
  windowMs: HOUR,
  limit: 5,
  message: 'Too many registration attempts. Please try again later.',
});

// Google authentication protection
const googleLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 20,
  message: 'Too many Google sign-in attempts. Please try again later.',
});

// Contact form protection
const contactLimiter = createLimiter({
  windowMs: HOUR,
  limit: 5,
  message: 'Too many contact requests. Please try again later.',
});

// Custom jewellery request protection
const customRequestLimiter = createLimiter({
  windowMs: HOUR,
  limit: 5,
  message: 'Too many custom jewellery requests. Please try again later.',
});

// Newsletter protection
const newsletterLimiter = createLimiter({
  windowMs: HOUR,
  limit: 5,
  message: 'Too many subscription attempts. Please try again later.',
});

// Public order tracking protection
const trackingLimiter = createLimiter({
  windowMs: 15 * MINUTE,
  limit: 20,
  message: 'Too many order tracking requests. Please try again later.',
});

module.exports = {
  apiLimiter,
  loginLimiter,
  registerLimiter,
  googleLimiter,
  contactLimiter,
  customRequestLimiter,
  newsletterLimiter,
  trackingLimiter,
};
