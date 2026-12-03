import { Router } from 'express'
import { createSnippetController } from '../controllers/snippetController.js'
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js'
import { validateRequest } from '../middleware/validateRequest.js'
import {
  createSnippetSchema,
  snippetIdParamSchema,
  unlockSnippetSchema,
} from '../validators/snippetValidator.js'

export function createSnippetRoutes(snippetService, limiters = {}) {
  const router = Router()
  const controller = createSnippetController(snippetService)
  const passthrough = (_req, _res, next) => next()

  const createLimiter = limiters.createSnippetLimiter || passthrough
  const unlockLimiter = limiters.unlockSnippetLimiter || passthrough

  router.get('/mine', requireAuth, controller.listMine)

  router.post(
    '/',
    optionalAuth,
    createLimiter,
    validateRequest({ bodySchema: createSnippetSchema }),
    controller.create,
  )

  router.get(
    '/:id',
    optionalAuth,
    validateRequest({ paramsSchema: snippetIdParamSchema }),
    controller.getById,
  )

  router.post(
    '/:id/unlock',
    optionalAuth,
    unlockLimiter,
    validateRequest({
      paramsSchema: snippetIdParamSchema,
      bodySchema: unlockSnippetSchema,
    }),
    controller.unlock,
  )

  router.post(
    '/:id/save',
    requireAuth,
    validateRequest({ paramsSchema: snippetIdParamSchema }),
    controller.saveToAccount,
  )

  router.delete(
    '/:id/save',
    requireAuth,
    validateRequest({ paramsSchema: snippetIdParamSchema }),
    controller.unsaveFromAccount,
  )

  router.delete(
    '/:id',
    optionalAuth,
    validateRequest({ paramsSchema: snippetIdParamSchema }),
    controller.remove,
  )

  return router
}
