export function createSnippetController(snippetService) {
  return {
    async create(req, res) {
      const created = await snippetService.createSnippet({
        ...req.validatedBody,
        userId: req.user?.id ?? null,
      })
      return res.status(201).json({
        success: true,
        data: created,
      })
    },

    async getById(req, res) {
      const snippet = await snippetService.getSnippetById(req.validatedParams.id, {
        userId: req.user?.id ?? null,
      })
      return res.status(200).json({
        success: true,
        data: snippet,
      })
    },

    async unlock(req, res) {
      const snippet = await snippetService.unlockSnippetById(
        req.validatedParams.id,
        req.validatedBody.password,
        { userId: req.user?.id ?? null },
      )
      return res.status(200).json({
        success: true,
        data: snippet,
      })
    },

    async remove(req, res) {
      const deletionToken = req.get('X-Deletion-Token')
      const result = await snippetService.deleteSnippetById(
        req.validatedParams.id,
        deletionToken,
        { userId: req.user?.id ?? null },
      )
      return res.status(200).json({
        success: true,
        data: result,
      })
    },

    async listMine(req, res) {
      const snippets = await snippetService.listUserSnippets(req.user.id)
      return res.status(200).json({
        success: true,
        data: { snippets },
      })
    },

    async saveToAccount(req, res) {
      const result = await snippetService.saveSnippetForUser(
        req.user.id,
        req.validatedParams.id,
      )
      return res.status(200).json({
        success: true,
        data: result,
      })
    },

    async unsaveFromAccount(req, res) {
      const result = await snippetService.unsaveSnippetForUser(
        req.user.id,
        req.validatedParams.id,
      )
      return res.status(200).json({
        success: true,
        data: result,
      })
    },
  }
}
