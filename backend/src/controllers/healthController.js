export function createHealthController(checkDatabase) {
  return {
    async getHealth(_req, res) {
      if (!checkDatabase) {
        return res.status(200).json({
          success: true,
          data: {
            status: 'ok',
            service: 'cloud-paste-api',
            database: 'not_configured',
            timestamp: new Date().toISOString(),
          },
        })
      }

      try {
        await checkDatabase()
        return res.status(200).json({
          success: true,
          data: {
            status: 'ok',
            service: 'cloud-paste-api',
            database: 'connected',
            timestamp: new Date().toISOString(),
          },
        })
      } catch (err) {
        console.error('[Health Check] Database connectivity failed:', err?.message || err)
        return res.status(503).json({
          success: false,
          error: {
            code: 'DATABASE_UNAVAILABLE',
            message: 'Database connectivity check failed.',
          },
        })
      }
    },
  }
}
