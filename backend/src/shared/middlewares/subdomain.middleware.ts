import { appError, catchAsync } from '@/shared/errors'

export const subdomainMiddleware = catchAsync( async ( req, res, next,) => {
  if (!req.subdomain) return next( appError('customer only work with subdomain, and subdomain is missing from headers') )
  next() 
})
