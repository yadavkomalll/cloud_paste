import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createPool } from './db.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const migrationsDir = path.resolve(__dirname, '../../../database/migrations')

async function runMigrations() {
  const pool = createPool()

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `)

    const entries = await fs.readdir(migrationsDir)
    const sqlFiles = entries.filter((name) => name.endsWith('.sql')).sort()

    for (const filename of sqlFiles) {
      const existing = await pool.query(
        'SELECT 1 FROM schema_migrations WHERE filename = $1',
        [filename],
      )
      if (existing.rowCount > 0) {
        console.log(`[Migrate] Already applied: ${filename}`)
        continue
      }

      const sqlPath = path.join(migrationsDir, filename)
      const sql = await fs.readFile(sqlPath, 'utf8')

      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        await client.query(sql)
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [filename],
        )
        await client.query('COMMIT')
        console.log(`[Migrate] Applied: ${filename}`)
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      } finally {
        client.release()
      }
    }

    console.log('[Migrate] All migrations are up to date.')
  } finally {
    await pool.end()
  }
}

runMigrations().catch((err) => {
  console.error('[Migrate] Migration failed:', err?.message || err)
  process.exit(1)
})
