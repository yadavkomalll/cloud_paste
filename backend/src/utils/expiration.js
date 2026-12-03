import { AppError } from './AppError.js'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

export const EXPIRATION_DURATIONS_MS = Object.freeze({
  '10min': 10 * MINUTE_MS,
  '1hour': HOUR_MS,
  '24hours': DAY_MS,
  '7days': 7 * DAY_MS,
  never: null,
})

export function calculateExpiresAt(expirationKey, now = new Date()) {
  if (!(expirationKey in EXPIRATION_DURATIONS_MS)) {
    throw new AppError('Invalid expiration value.', 400, 'INVALID_EXPIRATION')
  }

  const durationMs = EXPIRATION_DURATIONS_MS[expirationKey]
  if (durationMs === null) {
    return null
  }

  return new Date(now.getTime() + durationMs)
}

export function isSnippetExpired(expiresAt, now = new Date()) {
  if (!expiresAt) return false
  const expiryTime = new Date(expiresAt).getTime()
  if (Number.isNaN(expiryTime)) return true
  return expiryTime <= now.getTime()
}
