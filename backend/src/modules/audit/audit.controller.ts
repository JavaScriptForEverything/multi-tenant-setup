// src/controllers/audit.controller.ts
import type { IApiResponse } from '@/shared/types/common.type'
import { getDatabaseConnection, apiFeatures, IQuery, populateAuditBelongsTo } from '@/infrastructure/database'
import { appError, catchAsync } from '@/shared/errors'

import { getAuditModel } from './audit.model'
import { IAuditDocument } from './audit.type'



// GET 	/api/audits
export const getAll = catchAsync<{}, IApiResponse<IAuditDocument[]>, any, IQuery>(async (req, res, next) => {
	const databaseConnection = await getDatabaseConnection(req);
	const AuditModel = getAuditModel(databaseConnection)

	const filter = {}
  const { query, total } = await apiFeatures(AuditModel, req.query, filter)
  const audits = await query

	const promises = audits.map( audit => populateAuditBelongsTo({ audit, connection: databaseConnection, selectedFields: 'name' }))
	await Promise.all(promises)

	res.status(200).json({
		status: 'success',
		count: audits.length,
		total,
		data: audits,
	})
})


// GET 	/api/audits/:auditId
export const getById = catchAsync<{ auditId: string }, IApiResponse<IAuditDocument>, void, IQuery >(async (req, res, next) => {
  const { auditId } = req.params

  const databaseConnection = await getDatabaseConnection(req)
	const AuditModel = getAuditModel(databaseConnection)

  const audit = await AuditModel.findById(auditId)
  if(!audit) return next(appError("no audit found", 404, ))

	// Step-3.2: Populate All dynamically
	await populateAuditBelongsTo({ audit, connection: databaseConnection, selectedFields: 'name' })

	res.status(200).json({
		status: 'success',
		data: audit,
	})
})













/*
// HardCoded Example
export const getById = catchAsync<{ auditId: string }, IApiResponse<IAuditDocument>, void, IQuery >(async (req, res, next) => {
  const { auditId } = req.params

  const databaseConnection = await getDatabaseConnection(req)
	const AuditModel = getAuditModel(databaseConnection)

	// must exists before populate, even in hook	
	getUserModel(databaseConnection)
  const ModuleGroupModel = getModuleGroupModel(databaseConnection)

  const audit = await AuditModel.findById(auditId)
  if(!audit) return next(appError("no audit found", 404, ))

	// Method-1: Populate from schema's ref
  await audit.populate('performedBy updatedBy deletedBy', "name email profilePicture")

	// await audit.populate('belongsTo', 'name',)
	await ModuleGroupModel.populate(audit, {
		path: "belongsTo",
		model: ModuleGroupModel, 			// hard coded single module, need dynamically
		select: "name",
	})

	res.status(200).json({
		status: 'success',
		data: audit,
	})
})


// Example-1: Dynamic Model Register, Step by step
export const getById = catchAsync<{ auditId: string }, IApiResponse<IAuditDocument>, void, IQuery >(async (req, res, next) => {
  const { auditId } = req.params

  const databaseConnection = await getDatabaseConnection(req)
	const AuditModel = getAuditModel(databaseConnection)

  const audit = await AuditModel.findById(auditId)
  if(!audit) return next(appError("no audit found", 404, ))


	// Step-2: Register all models
	registerAllModels(databaseConnection)


	// Step-3.1: Populate User, 		Get Dynamic Model to populate
		const UserModel = getModelByName(databaseConnection, ModelCollection.User) 	// get single model by name
		await UserModel.populate(audit, {
			path: "performedBy updatedBy deletedBy",
			model: UserModel,
			select: "name email profilePicture",
		})

	// Step-3.2: Populate All dynamically
	if(audit.entity) {
		const EntryModel = getModelByName(databaseConnection, audit.entity) 			// Get Dynamic Model to populate
		await EntryModel.populate(audit, {
			path: "belongsTo",
			model: EntryModel,
			select: "name",
		})
	}

	res.status(200).json({
		status: 'success',
		data: audit,
	})
})

// Example-2: Dynamic Model Register, with registerAllModels function
export const getById = catchAsync<{ auditId: string }, IApiResponse<IAuditDocument>, void, IQuery >(async (req, res, next) => {
  const { auditId } = req.params

  const databaseConnection = await getDatabaseConnection(req)
	const AuditModel = getAuditModel(databaseConnection)

  const audit = await AuditModel.findById(auditId)
  if(!audit) return next(appError("no audit found", 404, ))


	// Step-2: Register all models
	registerAllModels(databaseConnection)


	// Step-3.1: Populate User, 		Get Dynamic Model to populate
		const UserModel = getModelByName(databaseConnection, ModelCollection.User) 	// get single model by name
		await UserModel.populate(audit, {
			path: "performedBy updatedBy deletedBy",
			model: UserModel,
			select: "name email profilePicture",
		})

	// Step-3.2: Populate All dynamically
	if(audit.entity) {
		const EntryModel = getModelByName(databaseConnection, audit.entity) 			// Get Dynamic Model to populate
		await EntryModel.populate(audit, {
			path: "belongsTo",
			model: EntryModel,
			select: "name",
		})
	}

	res.status(200).json({
		status: 'success',
		data: audit,
	})
})

// Example-3: Dynamic Model Register, with helper function
export const getById = catchAsync<{ auditId: string }, IApiResponse<IAuditDocument>, void, IQuery >(async (req, res, next) => {
  const { auditId } = req.params

  const databaseConnection = await getDatabaseConnection(req)
	const AuditModel = getAuditModel(databaseConnection)

  const audit = await AuditModel.findById(auditId)
  if(!audit) return next(appError("no audit found", 404, ))


	// Step-2: Register all models
	registerAllModels(databaseConnection)


	// Step-3.1: Populate User, 		Get Dynamic Model to populate
		const UserModel = getModelByName(databaseConnection, ModelCollection.User) 	// get single model by name
		await UserModel.populate(audit, {
			path: "performedBy updatedBy deletedBy",
			model: UserModel,
			select: "name email profilePicture",
		})

	// Step-3.2: Populate All dynamically
	await populateAuditBelongsTo({ audit, connection: databaseConnection, selectedFields: 'name' })

	res.status(200).json({
		status: 'success',
		data: audit,
	})
})

*/





