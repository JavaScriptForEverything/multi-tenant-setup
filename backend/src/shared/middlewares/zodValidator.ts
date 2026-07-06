import type { RequestHandler } from 'express'
import type { ZodSchema } from 'zod'
// import { appError } from '@/shared/errors'

export const zodValidate = (schema: ZodSchema, source: 'body' | 'query' | 'params' = 'body'): RequestHandler => {

  return async (req, _res, next) => {
    const result = await schema.safeParseAsync(req[source])

    if (!result.success) {
      const firstIssue = result.error.issues[0]

      // return next(appError( firstIssue.message, 400, 'ValidationError'))
      return _res.status(400).json({ 
				status: 'validationError',
				message: firstIssue.message ,
				errors: result.error.issues
			})
    }

   	req[source] = result.data 				// override user input only with valid data
    next()
  }
}

// router.route('/').post( zodValidate(moduleGroupCreate), moduleGroupController.create)