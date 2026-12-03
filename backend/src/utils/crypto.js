import bcrypt from 'bcrypt'
import crypto from 'node:crypto'

const BCRYPT_ROUNDS = 10

export function generateSnippetId() {
  return crypto.randomUUID()
}

export function generateDeletionToken() {
  return crypto.randomBytes(32).toString('hex')
}

export function hashDeletionToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex')
}

export function verifyDeletionToken(providedToken, storedHash) {
  if (!providedToken || !storedHash) return false

  const candidateHash = hashDeletionToken(providedToken)
  const candidateBuf = Buffer.from(candidateHash, 'hex')
  const storedBuf = Buffer.from(storedHash, 'hex')

  if (candidateBuf.length === 0 || candidateBuf.length !== storedBuf.length) {
    return false
  }

  return crypto.timingSafeEqual(candidateBuf, storedBuf)
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false
  return bcrypt.compare(password, storedHash)
}
