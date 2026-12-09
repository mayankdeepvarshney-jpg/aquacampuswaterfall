/**
 * Validation, XSS Sanitization, Volunteer Auth, Error Helper, and Rate Limiter
 */

class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function createError(status, message, details) {
  return new ApiError(status, message, details);
}

/**
 * Strip HTML tags / script payloads to prevent stored XSS while keeping readable text.
 */
function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function isValidIsoDate(str) {
  if (typeof str !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(str + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

function getExpectedVolunteerPassword() {
  return process.env.VOLUNTEER_PASSWORD || process.env.ADMIN_PASSWORD || 'volunteer123';
}

function isVolunteerPasswordValid(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false;
  return candidate === getExpectedVolunteerPassword();
}

/**
 * Basic fixed-window in-memory rate limiter (120 requests per 60s per IP).
 */
function createRateLimiter({ windowMs = 60 * 1000, max = 120 } = {}) {
  const hits = new Map();

  return function rateLimiter(req, res, next) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a minute and try again.'
      });
    }
    return next();
  };
}

module.exports = {
  ApiError,
  createError,
  sanitizeText,
  isValidIsoDate,
  getExpectedVolunteerPassword,
  isVolunteerPasswordValid,
  createRateLimiter
};
