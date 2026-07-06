// src/database/registerModels.ts
import type { Connection } from 'mongoose'

import { ModelCollection } from '@/constants'
import { getAuditModel } from '@/modules/audit/audit.model'
import { getModuleGroupModel } from '@/modules/moduleGroup/moduleGroup.model'
import { getUserModel } from '@/modules/user/user.model'
import { getModuleModel } from '@/modules/module/module.model'
import { appError } from '@/shared/errors'
// ... import other model getters


type ModelGetter = (connection: Connection) => any
export const modelGetters: Record<string, ModelGetter> = {
  [ModelCollection.User]: getUserModel,
  [ModelCollection.Audit]: getAuditModel,
  [ModelCollection.Module]: getModuleModel,
  [ModelCollection.ModuleGroup]: getModuleGroupModel,
  // Add all your models here
}

export const getModelByName = (connection: Connection, modelName: string) => {
  const getter = modelGetters[modelName]
  if(!getter) throw appError(`Model getter not found for: ${modelName}`)
  
  return getter(connection)
}

export const registerAllModels = (connection: Connection) => {
  Object.values(modelGetters).forEach(getter => getter(connection))
}



/* Example: 

Register Single User:

		const UserModel = getModelByName(databaseConnection, ModelCollection.User) 	// get single model by name
		await UserModel.populate(audit, {
			path: "performedBy updatedBy deletedBy",
			model: UserModel,
			select: "name email profilePicture",
		})



	Sample:

			export const getById = catchAsync(async (req, res, next) => {
				const { auditId } = req.params

				const databaseConnection = await getDatabaseConnection(req)
				const AuditModel = getAuditModel(databaseConnection)

				const audit = await AuditModel.findById(auditId)
				if(!audit) return next(appError("no audit found", 404, ))

				// Step-1: Register all models
				const UserModel = getUserModel(databaseConnection)
				const ModuleGroupModel = getModuleGroupModel(databaseConnection)


				// Step-2: populate one by one

				await audit.populate('performedBy updatedBy deletedBy', "name email profilePicture")
				await ModuleGroupModel.populate(audit, {
					path: "belongsTo",
					model: ModuleGroupModel,
					select: "name",
				})

				res.status(200).json({ status: 'success', data: audit, })
			})


	Sample: Example-1 : Dynamic Model, as Regular Steps

export const getById = catchAsync(async (req, res, next) => {
  const { auditId } = req.params

  const databaseConnection = await getDatabaseConnection(req)
	const AuditModel = getAuditModel(databaseConnection)


  const audit = await AuditModel.findById(auditId)
  if(!audit) return next(appError("no audit found", 404, ))


	// Step-2: Register all models
	registerAllModels(databaseConnection) 			// Step-1: Create Helper register model


	await audit.populate('performedBy updatedBy deletedBy', "name email profilePicture")

	if(audit.entity) {
		const EntryModel = getModelByName(databaseConnection, audit.entity)
		await EntryModel.populate(audit, {
			path: "belongsTo",
			model: EntryModel,
			select: "name",
		})
	}

	res.status(200).json({ status: 'success', data: audit, })
})


*/