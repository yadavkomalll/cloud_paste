import { isSnippetExpired } from '../utils/expiration.js'

export function createMemorySnippetRepository() {
  const store = new Map()
  const saved = new Map() // userId -> Map<snippetId, savedAtIso>

  return {
    async insert(record) {
      const row = {
        id: record.id,
        user_id: record.userId ?? null,
        title: record.title ?? null,
        content: record.content,
        language: record.language,
        created_at: record.createdAt.toISOString(),
        expires_at: record.expiresAt ? record.expiresAt.toISOString() : null,
        password_hash: record.passwordHash ?? null,
        deletion_token_hash: record.deletionTokenHash,
      }
      store.set(row.id, row)
      return row
    },

    async findById(id) {
      return store.get(id) ?? null
    },

    async deleteById(id) {
      for (const userBookmarks of saved.values()) {
        userBookmarks.delete(id)
      }
      return store.delete(id)
    },

    async deleteExpired(now = new Date()) {
      let deleted = 0
      for (const [id, row] of store.entries()) {
        if (isSnippetExpired(row.expires_at, now)) {
          store.delete(id)
          for (const userBookmarks of saved.values()) {
            userBookmarks.delete(id)
          }
          deleted += 1
        }
      }
      return deleted
    },

    async findSavedAndOwnedByUser(userId, now = new Date()) {
      const userBookmarks = saved.get(userId) || new Map()
      const results = []

      for (const row of store.values()) {
        if (isSnippetExpired(row.expires_at, now)) continue
        const isOwner = row.user_id === userId
        const isSaved = userBookmarks.has(row.id)
        if (!isOwner && !isSaved) continue

        results.push({
          ...row,
          is_owner: isOwner,
          is_saved: isSaved,
          saved_at: userBookmarks.get(row.id) ?? row.created_at,
        })
      }

      return results.sort((a, b) => new Date(b.saved_at) - new Date(a.saved_at))
    },

    async isSavedByUser(userId, snippetId) {
      return Boolean(saved.get(userId)?.has(snippetId))
    },

    async saveForUser(userId, snippetId) {
      if (!saved.has(userId)) {
        saved.set(userId, new Map())
      }
      saved.get(userId).set(snippetId, new Date().toISOString())
    },

    async unsaveForUser(userId, snippetId) {
      saved.get(userId)?.delete(snippetId)
    },
  }
}
