import { AsyncRequestHandler } from '@/shared/types/common.type'
import { RequestHandler } from 'express'

// export const catchAsync = (fn: AsyncRequestHandler ): RequestHandler => {
// 	return (req:Request, res:Response, next:NextFunction) => {
// 		return fn(req, res, next).catch(next)
// 	}
export const catchAsync = < Params = any, ResBody = any, ReqBody = any, ReqQuery = any >( fn: AsyncRequestHandler<Params, ResBody, ReqBody, ReqQuery>): RequestHandler<Params, ResBody, ReqBody, ReqQuery> => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};
