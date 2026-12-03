import { AppError } from '../utils/AppError.js'

export function validateRequest({ bodySchema, paramsSchema }) {
  return (req, _res, next) => {
    if (paramsSchema) {
      const parsedParams = paramsSchema.safeParse(req.params)
      if (!parsedParams.success) {
        const firstIssue = parsedParams.error.issues[0]
        return next(
          new AppError(
            firstIssue?.message || 'Invalid request parameters.',
            400,
            'INVALID_SNIPPET_ID',
          ),
        )
      }
      req.validatedParams = parsedParams.data
    }

    if (bodySchema) {
      const parsedBody = bodySchema.safeParse(req.body)
      if (!parsedBody.success) {
        const firstIssue = parsedBody.error.issues[0]
        const isTooLarge = firstIssue?.params?.code === 'PAYLOAD_TOO_LARGE'
        return next(
          new AppError(
            firstIssue?.message || 'Invalid request payload.',
            isTooLarge ? 413 : 400,
            isTooLarge ? 'PAYLOAD_TOO_LARGE' : 'VALIDATION_ERROR',
          ),
        )
      }
      req.validatedBody = parsedBody.data
    }

    return next()
  }
}
