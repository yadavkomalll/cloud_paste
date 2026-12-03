import { AppError } from '../utils/AppError.js'
import { verifyAccessToken } from '../utils/jwt.js'

function extractBearerToken(req) {
  const header = req.get('Authorization')
  if (!header || !header.startsWith('Bearer ')) return null
  const token = header.slice(7).trim()
  return token || null
}

export function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req)
  if (!token) {
    req.user = null
    return next()
  }

  try {
    const decoded = verifyAccessToken(token)
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
    }
  } catch {
    req.user = null
  }
  return next()
}

export function requireAuth(req, _res, next) {
  const token = extractBearerToken(req)
  if (!token) {
    return next(new AppError('Authentication required.', 401, 'AUTH_REQUIRED'))
  }

  try {
    const decoded = verifyAccessToken(token)
    req.user = {
      id: decoded.sub,
      email: decoded.email,
      name: decoded.name,
    }
    return next()
  } catch {
    return next(new AppError('Invalid or expired session token.', 401, 'INVALID_TOKEN'))
  }
}
