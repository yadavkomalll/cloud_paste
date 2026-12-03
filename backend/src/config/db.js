import pg from 'pg'
import { env } from './env.js'

const { Pool } = pg

export function createPool() {
  const sslConfig = env.db.ssl ? { rejectUnauthorized: false } : false

  const poolConfig = env.db.connectionString
    ? {
        connectionString: env.db.connectionString,
        ssl: sslConfig,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      }
    : {
        host: env.db.host,
        port: env.db.port,
        database: env.db.database,
        user: env.db.user,
        password: env.db.password,
        ssl: sslConfig,
        max: 10,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 10000,
      }

  const pool = new Pool(poolConfig)

  pool.on('error', (err) => {
    console.error('[PostgreSQL Pool Error]', err?.message || err)
  })

  return pool
}
