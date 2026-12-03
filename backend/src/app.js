import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { createRateLimiters } from './middleware/rateLimiter.js'
import { createAuthRoutes } from './routes/authRoutes.js'
import { createHealthRoutes } from './routes/healthRoutes.js'
import { createSnippetRoutes } from './routes/snippetRoutes.js'
import { createAuthService } from './services/authService.js'
import { createMemorySnippetRepository } from './services/memorySnippetRepository.js'
import { createMemoryUserRepository } from './services/memoryUserRepository.js'
import { createSnippetService } from './services/snippetService.js'

export function createApp({
  snippetService,
  authService,
  checkDatabase,
  enableRateLimiting = true,
} = {}) {
  const app = express()
  const resolvedSnippetService =
    snippetService || createSnippetService(createMemorySnippetRepository())
  const resolvedAuthService =
    authService || createAuthService(createMemoryUserRepository())
  const limiters = enableRateLimiting ? createRateLimiters() : {}

  app.use(helmet())
  app.use(
    cors({
      origin: env.corsOrigin,
      methods: ['GET', 'POST', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Deletion-Token'],
    }),
  )
  app.use(express.json({ limit: '600kb' }))

  if (limiters.generalApiLimiter) {
    app.use('/api', limiters.generalApiLimiter)
  }

  app.use('/api/health', createHealthRoutes(checkDatabase))
  app.use('/api/auth', createAuthRoutes(resolvedAuthService, limiters))
  app.use('/api/snippets', createSnippetRoutes(resolvedSnippetService, limiters))

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'API endpoint not found.',
      },
    })
  })

  app.use(errorHandler)

  return {
    app,
    snippetService: resolvedSnippetService,
    authService: resolvedAuthService,
  }
}
