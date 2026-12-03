export function createPgSnippetRepository(pool) {
  return {
    async insert(record) {
      const query = `
        INSERT INTO snippets (
          id,
          user_id,
          title,
          content,
          language,
          created_at,
          expires_at,
          password_hash,
          deletion_token_hash
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING
          id,
          user_id,
          title,
          content,
          language,
          created_at,
          expires_at,
          password_hash,
          deletion_token_hash
      `

      const values = [
        record.id,
        record.userId ?? null,
        record.title ?? null,
        record.content,
        record.language,
        record.createdAt,
        record.expiresAt ?? null,
        record.passwordHash ?? null,
        record.deletionTokenHash,
      ]

      const result = await pool.query(query, values)
      return result.rows[0]
    },

    async findById(id) {
      const query = `
        SELECT
          id,
          user_id,
          title,
          content,
          language,
          created_at,
          expires_at,
          password_hash,
          deletion_token_hash
        FROM snippets
        WHERE id = $1
      `
      const result = await pool.query(query, [id])
      return result.rows[0] ?? null
    },

    async deleteById(id) {
      const result = await pool.query('DELETE FROM snippets WHERE id = $1', [id])
      return result.rowCount > 0
    },

    async deleteExpired(now = new Date()) {
      const result = await pool.query(
        'DELETE FROM snippets WHERE expires_at IS NOT NULL AND expires_at <= $1',
        [now],
      )
      return result.rowCount ?? 0
    },

    async findSavedAndOwnedByUser(userId, now = new Date()) {
      const query = `
        SELECT
          s.id,
          s.user_id,
          s.title,
          s.language,
          s.created_at,
          s.expires_at,
          (s.password_hash IS NOT NULL) AS is_protected,
          (s.user_id = $1) AS is_owner,
          (ss.snippet_id IS NOT NULL) AS is_saved,
          COALESCE(ss.saved_at, s.created_at) AS sort_time
        FROM snippets s
        LEFT JOIN saved_snippets ss
          ON ss.snippet_id = s.id AND ss.user_id = $1
        WHERE (s.user_id = $1 OR ss.user_id = $1)
          AND (s.expires_at IS NULL OR s.expires_at > $2)
        ORDER BY sort_time DESC
        LIMIT 100
      `
      const result = await pool.query(query, [userId, now])
      return result.rows
    },

    async isSavedByUser(userId, snippetId) {
      const result = await pool.query(
        'SELECT 1 FROM saved_snippets WHERE user_id = $1 AND snippet_id = $2',
        [userId, snippetId],
      )
      return result.rowCount > 0
    },

    async saveForUser(userId, snippetId) {
      await pool.query(
        `
          INSERT INTO saved_snippets (user_id, snippet_id)
          VALUES ($1, $2)
          ON CONFLICT (user_id, snippet_id) DO NOTHING
        `,
        [userId, snippetId],
      )
    },

    async unsaveForUser(userId, snippetId) {
      await pool.query(
        'DELETE FROM saved_snippets WHERE user_id = $1 AND snippet_id = $2',
        [userId, snippetId],
      )
    },
  }
}
