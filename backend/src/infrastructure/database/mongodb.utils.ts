// src/infrastructure/database/mongodb.utils.ts
import type { ClientSession, Connection } from 'mongoose'


/* 											(1)
	1. Must be awaited  : await runInTransaction( databaseConnection, async () => {})
	2. throw error immediately instead of passing to next which throw very end

		if(!moduleGroup) return next(appError( 'no moduleGroup found')) 		=> Wrong
		if(!moduleGroup) throw appError( 'no moduleGroup found') 						=> Right way
*/ 
export const runInTransaction = async <T>( conn: Connection, fn: (session: ClientSession) => Promise<T>): Promise<T> => {
  const session = await conn.startSession()

  try {
    let result: T

    await session.withTransaction(async () => {
      result = await fn(session)
    }, {
      readConcern: { level: 'local' },
      writeConcern: { w: 'majority' }
    })

    return result!

  } finally {
    session.endSession()
  }
}
