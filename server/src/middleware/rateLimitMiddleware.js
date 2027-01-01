import { rateLimit } from 'express-rate-limit';

/**
 * Rate limiter for authentication endpoints to protect against brute-force attempts.
 * Skipped in automated test runs (NODE_ENV === 'test').
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 auth requests per window
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});
