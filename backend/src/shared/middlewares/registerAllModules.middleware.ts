import { catchAsync } from '@/shared/errors'
import { getDatabaseConnection } from '@/infrastructure/database/database'
import { registerAllModels } from '@/infrastructure/database/registerModels'


export const registerAllModelsMiddleware = catchAsync( async (req, res, next) => {
	
  const databaseConnection = await getDatabaseConnection(req)
	registerAllModels(databaseConnection)

	next()
})