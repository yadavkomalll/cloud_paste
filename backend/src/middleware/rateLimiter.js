import rateLimit from 'express-rate-limit'

function createLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
        },
      })
    },
  })
}

export function createRateLimiters() {
  return {
    generalApiLimiter: createLimiter({
      windowMs: 15 * 60 * 1000,
      max: 200,
      message: 'Too many requests. Please slow down and try again shortly.',
    }),
    createSnippetLimiter: createLimiter({
      windowMs: 15 * 60 * 1000,
      max: 30,
      message: 'Snippet creation limit reached. Please wait before creating more.',
    }),
    unlockSnippetLimiter: createLimiter({
      windowMs: 15 * 60 * 1000,
      max: 15,
      message: 'Too many password unlock attempts. Please try again later.',
    }),
    authLimiter: createLimiter({
      windowMs: 15 * 60 * 1000,
      max: 25,
      message: 'Too many authentication attempts. Please try again later.',
    }),
  }
}
