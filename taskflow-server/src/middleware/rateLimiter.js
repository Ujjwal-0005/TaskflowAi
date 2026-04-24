import rateLimit from 'express-rate-limit'

export const rateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,  // 15-minute window
    max: 500,                   // 500 requests per window per IP (increased for dev)
    standardHeaders: true,    // Return rate limit info in RateLimit-* headers
    legacyHeaders: false,
    message: { message: 'Too many requests, please try again later' },
    skip: (req) => req.path === '/health',  // health checks bypass
})

// Stricter limiter for auth endpoints
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,   // 20 auth attempts per 15 min (increased for dev)
    message: { message: 'Too many auth attempts' },
})