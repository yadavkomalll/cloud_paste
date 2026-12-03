import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(__dirname, '../../.env') })

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === '') return fallback
  return value === 'true' || value === '1'
}

const databaseUrl = process.env.DATABASE_URL?.trim() || ''
const nodeEnv = process.env.NODE_ENV || 'development'

export const env = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: parsePositiveInt(process.env.PORT, 5000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwt: Object.freeze({
    secret:
      process.env.JWT_SECRET?.trim() ||
      (nodeEnv === 'production' ? '' : 'dev-only-cloud-paste-jwt-secret'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  }),
  db: Object.freeze({
    connectionString: databaseUrl,
    ssl: parseBoolean(process.env.DB_SSL, Boolean(databaseUrl)),
    host: process.env.DB_HOST || 'localhost',
    port: parsePositiveInt(process.env.DB_PORT, 5432),
    database: process.env.DB_NAME || 'cloud_paste',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  }),
  maxContentBytes: parsePositiveInt(process.env.MAX_CONTENT_BYTES, 524288),
  cleanupCron: process.env.CLEANUP_CRON || '*/5 * * * *',
})
