export function createMemoryUserRepository() {
  const byId = new Map()
  const byEmail = new Map()

  return {
    async insert(user) {
      const row = {
        id: user.id,
        name: user.name,
        email: user.email,
        password_hash: user.passwordHash,
        created_at: user.createdAt.toISOString(),
      }
      byId.set(row.id, row)
      byEmail.set(row.email, row)
      return row
    },

    async findByEmail(email) {
      return byEmail.get(email) ?? null
    },

    async findById(id) {
      return byId.get(id) ?? null
    },
  }
}
