import cron from 'node-cron'
import { env } from '../config/env.js'

export async function runCleanupOnce(snippetService) {
  try {
    const deletedCount = await snippetService.purgeExpiredSnippets()
    if (deletedCount > 0) {
      console.log(`[Cleanup] Removed ${deletedCount} expired snippet(s).`)
    }
    return deletedCount
  } catch (err) {
    console.error('[Cleanup] Failed to remove expired snippets:', err?.message || err)
    return 0
  }
}

export function startCleanupJob(snippetService, schedule = env.cleanupCron) {
  if (!cron.validate(schedule)) {
    throw new Error(`Invalid cleanup cron expression: "${schedule}"`)
  }

  const task = cron.schedule(schedule, () => {
    void runCleanupOnce(snippetService)
  })

  console.log(`[Cleanup] Scheduled job active (${schedule})`)
  return task
}
