import { Router } from 'express'
import { createAuthController } from '../controllers/authController.js'
import { requireAuth } from '../middleware/authMiddleware.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { loginSchema, registerSchema } from '../validators/authValidator.js'

export function createAuthRoutes(authService, limiters = {}) {
  const router = Router()
  const controller = createAuthController(authService)
  const passthrough = (_req, _res, next) => next()
  const authLimiter = limiters.authLimiter || passthrough

  router.post(
    '/register',
    authLimiter,
    validateRequest({ bodySchema: registerSchema }),
    controller.register,
  )

  router.post(
    '/login',
    authLimiter,
    validateRequest({ bodySchema: loginSchema }),
    controller.login,
  )

  router.get('/me', requireAuth, controller.me)

  return router
}
