import { ErrorStatus, MyError } from '@/shared/types/common.type'

// const error = appError<'warning'>('my message', 200, 'warning')
export const appError = <Status extends string = ErrorStatus>( message: string = '', statusCode: number = 400, status: Status = 'error' as Status ): MyError<Status> => {
  const error = new Error(message) as MyError<Status>
  error.statusCode = statusCode
  error.status = status

  return error
}

