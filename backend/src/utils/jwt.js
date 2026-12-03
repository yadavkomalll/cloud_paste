import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from './AppError.js'

export function signAccessToken(user) {
  if (!env.jwt.secret) {
    throw new AppError('JWT signing secret is not configured.', 500, 'INTERNAL_ERROR')
  }
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  )
}

export function verifyAccessToken(token) {
  if (!env.jwt.secret) {
    throw new AppError('JWT signing secret is not configured.', 500, 'INTERNAL_ERROR')
  }
  return jwt.verify(token, env.jwt.secret)
}
