import { AppError } from '../utils/AppError.js'
import { generateSnippetId, hashPassword, verifyPassword } from '../utils/crypto.js'
import { signAccessToken } from '../utils/jwt.js'

function toPublicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  }
}

export function createAuthService(userRepository) {
  return {
    async register({ name, email, password }) {
      const existing = await userRepository.findByEmail(email)
      if (existing) {
        throw new AppError(
          'An account with this email already exists.',
          409,
          'EMAIL_IN_USE',
        )
      }

      const id = generateSnippetId()
      const passwordHash = await hashPassword(password)
      const createdAt = new Date()

      const row = await userRepository.insert({
        id,
        name,
        email,
        passwordHash,
        createdAt,
      })

      const user = toPublicUser(row)
      const token = signAccessToken(user)
      return { user, token }
    },

    async login({ email, password }) {
      const row = await userRepository.findByEmail(email)
      if (!row) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
      }

      const isValid = await verifyPassword(password, row.password_hash)
      if (!isValid) {
        throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
      }

      const user = toPublicUser(row)
      const token = signAccessToken(user)
      return { user, token }
    },

    async getCurrentUser(userId) {
      const row = await userRepository.findById(userId)
      if (!row) {
        throw new AppError('User account not found.', 401, 'INVALID_TOKEN')
      }
      return toPublicUser(row)
    },
  }
}
