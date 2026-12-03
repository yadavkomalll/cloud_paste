import { Router } from 'express'
import { createHealthController } from '../controllers/healthController.js'

export function createHealthRoutes(checkDatabase) {
  const router = Router()
  const controller = createHealthController(checkDatabase)

  router.get('/', controller.getHealth)

  return router
}
