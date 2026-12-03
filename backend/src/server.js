import { createApp } from './app.js'
import { createPool } from './config/db.js'
import { env } from './config/env.js'
import { startCleanupJob } from './jobs/cleanupJob.js'
import { createAuthService } from './services/authService.js'
import { createPgSnippetRepository } from './services/pgSnippetRepository.js'
import { createPgUserRepository } from './services/pgUserRepository.js'
import { createSnippetService } from './services/snippetService.js'

const pool = createPool()
const snippetRepository = createPgSnippetRepository(pool)
const userRepository = createPgUserRepository(pool)
const snippetService = createSnippetService(snippetRepository)
const authService = createAuthService(userRepository)
const checkDatabase = () => pool.query('SELECT 1')

const { app } = createApp({ snippetService, authService, checkDatabase })
const cleanupTask = startCleanupJob(snippetService)

const server = app.listen(env.port, () => {
  console.log(`Cloud Paste API listening on http://localhost:${env.port} (${env.nodeEnv})`)
})

async function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down gracefully...`)
  cleanupTask.stop()
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))
