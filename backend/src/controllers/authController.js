export function createAuthController(authService) {
  return {
    async register(req, res) {
      const result = await authService.register(req.validatedBody)
      return res.status(201).json({
        success: true,
        data: result,
      })
    },

    async login(req, res) {
      const result = await authService.login(req.validatedBody)
      return res.status(200).json({
        success: true,
        data: result,
      })
    },

    async me(req, res) {
      const user = await authService.getCurrentUser(req.user.id)
      return res.status(200).json({
        success: true,
        data: { user },
      })
    },
  }
}
