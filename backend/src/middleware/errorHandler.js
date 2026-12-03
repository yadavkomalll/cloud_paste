import { env } from '../config/env.js'
import { AppError } from '../utils/AppError.js'

export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: `Request body exceeds maximum allowed size (${env.maxContentBytes} bytes).`,
      },
    })
  }

  if (err instanceof SyntaxError && err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON in request body.',
      },
    })
  }

  if (err instanceof AppError) {
    const payload = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    }
    if (err.data !== null && err.data !== undefined) {
      payload.data = err.data
    }
    return res.status(err.statusCode).json(payload)
  }

  // Log unexpected server/database errors internally without exposing details to clients
  console.error('[Unhandled Error]', err?.message || err)

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred. Please try again later.',
    },
  })
}
