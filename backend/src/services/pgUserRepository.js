export function createPgUserRepository(pool) {
  return {
    async insert(user) {
      const query = `
        INSERT INTO users (id, name, email, password_hash, created_at)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, password_hash, created_at
      `
      const values = [user.id, user.name, user.email, user.passwordHash, user.createdAt]
      const result = await pool.query(query, values)
      return result.rows[0]
    },

    async findByEmail(email) {
      const result = await pool.query(
        'SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1',
        [email],
      )
      return result.rows[0] ?? null
    },

    async findById(id) {
      const result = await pool.query(
        'SELECT id, name, email, password_hash, created_at FROM users WHERE id = $1',
        [id],
      )
      return result.rows[0] ?? null
    },
  }
}
