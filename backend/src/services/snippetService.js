import { AppError } from '../utils/AppError.js'
import {
  generateDeletionToken,
  generateSnippetId,
  hashDeletionToken,
  hashPassword,
  verifyDeletionToken,
  verifyPassword,
} from '../utils/crypto.js'
import { calculateExpiresAt, isSnippetExpired } from '../utils/expiration.js'

function toPublicSnippet(row, { userId = null, isSaved = false } = {}) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    language: row.language,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    isProtected: Boolean(row.password_hash),
    isOwner: Boolean(userId && row.user_id === userId),
    isSaved: Boolean(isSaved),
  }
}

function toProtectedMetadata(row) {
  return {
    id: row.id,
    title: row.title,
    language: row.language,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    isProtected: true,
  }
}

function toSnippetSummary(row) {
  return {
    id: row.id,
    title: row.title,
    language: row.language,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    isProtected:
      typeof row.is_protected === 'boolean'
        ? row.is_protected
        : Boolean(row.password_hash),
    isOwner: Boolean(row.is_owner),
    isSaved: Boolean(row.is_saved),
  }
}

export function createSnippetService(repository) {
  async function findActiveRowOrThrow(id) {
    const row = await repository.findById(id)
    if (!row) {
      throw new AppError('Snippet not found.', 404, 'SNIPPET_NOT_FOUND')
    }
    if (isSnippetExpired(row.expires_at)) {
      throw new AppError(
        'This snippet has expired and is no longer accessible.',
        410,
        'SNIPPET_EXPIRED',
      )
    }
    return row
  }

  return {
    async createSnippet({ title, content, language, expiration, password, userId = null }) {
      const id = generateSnippetId()
      const deletionToken = generateDeletionToken()
      const deletionTokenHash = hashDeletionToken(deletionToken)
      const passwordHash = password ? await hashPassword(password) : null
      const createdAt = new Date()
      const expiresAt = calculateExpiresAt(expiration, createdAt)

      const row = await repository.insert({
        id,
        userId,
        title,
        content,
        language,
        createdAt,
        expiresAt,
        passwordHash,
        deletionTokenHash,
      })

      return {
        id: row.id,
        title: row.title,
        language: row.language,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
        isProtected: Boolean(row.password_hash),
        isOwner: Boolean(userId && row.user_id === userId),
        sharePath: `/p/${row.id}`,
        deletionToken,
      }
    },

    async getSnippetById(id, { userId = null } = {}) {
      const row = await findActiveRowOrThrow(id)

      if (row.password_hash) {
        throw new AppError(
          'Password is required to view this snippet.',
          401,
          'PASSWORD_REQUIRED',
          toProtectedMetadata(row),
        )
      }

      const isSaved =
        userId && repository.isSavedByUser
          ? await repository.isSavedByUser(userId, id)
          : false

      return toPublicSnippet(row, { userId, isSaved })
    },

    async unlockSnippetById(id, password, { userId = null } = {}) {
      const row = await findActiveRowOrThrow(id)

      if (row.password_hash) {
        const isValid = await verifyPassword(password, row.password_hash)
        if (!isValid) {
          throw new AppError('Incorrect snippet password.', 401, 'INVALID_PASSWORD')
        }
      }

      const isSaved =
        userId && repository.isSavedByUser
          ? await repository.isSavedByUser(userId, id)
          : false

      return toPublicSnippet(row, { userId, isSaved })
    },

    async deleteSnippetById(id, deletionToken, { userId = null } = {}) {
      const row = await repository.findById(id)
      if (!row) {
        throw new AppError('Snippet not found.', 404, 'SNIPPET_NOT_FOUND')
      }

      const isOwner = Boolean(userId && row.user_id && row.user_id === userId)

      if (!isOwner) {
        if (!deletionToken || typeof deletionToken !== 'string') {
          throw new AppError(
            'Deletion authorization token is required.',
            401,
            'DELETION_UNAUTHORIZED',
          )
        }

        const isAuthorized = verifyDeletionToken(
          deletionToken.trim(),
          row.deletion_token_hash,
        )
        if (!isAuthorized) {
          throw new AppError(
            'Invalid deletion token for this snippet.',
            403,
            'DELETION_UNAUTHORIZED',
          )
        }
      }

      await repository.deleteById(id)
      return { deleted: true, id }
    },

    async listUserSnippets(userId) {
      const rows = await repository.findSavedAndOwnedByUser(userId, new Date())
      return rows.map(toSnippetSummary)
    },

    async saveSnippetForUser(userId, snippetId) {
      await findActiveRowOrThrow(snippetId)
      await repository.saveForUser(userId, snippetId)
      return { saved: true, id: snippetId }
    },

    async unsaveSnippetForUser(userId, snippetId) {
      await repository.unsaveForUser(userId, snippetId)
      return { saved: false, id: snippetId }
    },

    async purgeExpiredSnippets() {
      return repository.deleteExpired(new Date())
    },
  }
}
