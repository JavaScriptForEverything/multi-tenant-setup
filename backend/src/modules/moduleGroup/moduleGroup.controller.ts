// /src/modules/moduleGroup/moduleGroup.controller.ts
import type { IApiResponse } from '@/shared/types'
import { isValidObjectId } from 'mongoose'
import { runInTransaction, getDatabaseConnection, apiFeatures, IQuery } from '@/infrastructure/database'
import { config } from '@/config';
import { ModelCollection } from '@/constants'
import { catchAsync, appError } from '@/shared/errors'

// domain
import { getAuditModel, AuditAction } from '@/modules/audit'
import type { IModuleGroupBulkCreate, IModuleGroupBulkDelete, IModuleGroupBulkRestore, IModuleGroupBulkUpdate, IModuleGroupCreate, IModuleGroupDelete, IModuleGroupRestore, IModuleGroupUpdate } from './moduleGroup.validator'
import { getModuleGroupModel } from './moduleGroup.model'
import { IModuleGroupDocument } from './moduleGroup.type'
import * as moduleGroupDto from './moduleGroup.dto'




// GET 	/api/module-groups
export const getAll = catchAsync<{}, IApiResponse<IModuleGroupDocument[]>, any, IQuery>(async (req, res, next) => {
	const databaseConnection = await getDatabaseConnection(req);
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)

	const filter = { isDeleted: { $ne: true } } 	// instead of {} which leak deleted entires
  const { query, total } = await apiFeatures(ModuleGroupModel, req.query, filter)
  const moduleGroups = await query

	res.status(200).json({
		status: 'success',
		total,
		count: moduleGroups.length,
		data: moduleGroups,
	})
})


// POST 	/api/module-groups/
export const create = catchAsync<{}, IApiResponse<IModuleGroupDocument>, IModuleGroupCreate, IQuery>(async (req, res, next) => {
  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleGroupModel = getModuleGroupModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = moduleGroupDto.filterCreateBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {

    const [moduleGroup] = await ModuleGroupModel.create([{
			...filteredBody,
			createdBy,
			createdAt: new Date(),
		}], { session })
    if(!moduleGroup) throw appError('ModuleGroup creation failed', 500)
    
    const [audit] = await AuditModel.create([{
			performedBy: createdBy,
			belongsTo: moduleGroup._id.toString(),
			entity: ModelCollection.ModuleGroup,
			action: AuditAction.CREATE,
			ipAddress: req.ip!,
			reason: filteredBody.reason,
			details: filteredBody.details,
		}], { session })
    if(!audit) throw appError('audit creation failed', 500)


    res.status(201).json({
      status: 'success',
      data: moduleGroup,
    })
  })
})

// GET 	/api/module-groups/:moduleGroupId
export const getById = catchAsync<{ moduleGroupId: string }, IApiResponse<IModuleGroupDocument>, void, IQuery >(async (req, res, next) => {
  const { moduleGroupId } = req.params
	if(!isValidObjectId(moduleGroupId)) return next(appError('Not valid ObjectId'))

  const databaseConnection = await getDatabaseConnection(req)
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)

	const moduleGroup = await ModuleGroupModel.findOne({ _id: moduleGroupId, isDeleted: { $ne: true } }).setOptions({ includeDeleted: false })
  if(!moduleGroup) return next(appError("no moduleGroup found", 404, ))

	// Method-1: Populate from schema's ref
  // await moduleGroup.populate('createdBy', "name email profilePicture")

	// // Method-2: Populate from without any schema's ref
  // await ModuleGroupModel.populate(moduleGroup, {
  //   path: "createdBy",
  //   model: UserModel,
  //   select: "name email profilePicture",
  // });

	res.status(200).json({
		status: 'success',
		data: moduleGroup,
	})
})

// PATCH 	/api/module-groups/:moduleGroupId
export const updateById = catchAsync<{ moduleGroupId: string }, IApiResponse<IModuleGroupDocument>, IModuleGroupUpdate, IQuery>(async (req, res, next) => {
	const { moduleGroupId } = req.params;
	if(!isValidObjectId(moduleGroupId)) return next(appError('Not valid ObjectId'))

	const updatedBy = req.session?.userId
	if(!updatedBy) return next(appError('you are not logged in user', 404))

	const databaseConnection = await getDatabaseConnection(req)
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)
	const AuditModel = getAuditModel(databaseConnection)

	const filteredBody = moduleGroupDto.filterUpdateBody(req.body)
	filteredBody.updatedBy = updatedBy
	filteredBody.isUpdated = true
	filteredBody.updatedAt = new Date()

	const filter = { _id: moduleGroupId, isDeleted: { $ne: true } }
	const options = { new: true, runValidators: true }

	await runInTransaction(databaseConnection, async (session) => {

		// // Method-1: validate on update
		// const moduleGroup = await ModuleGroupModel.findOneAndUpdate( filter, filteredBody, options).session(session)
		// if(!moduleGroup) throw appError( 'no moduleGroup found')

		// // Method-2: validate before update
		const moduleGroup = await ModuleGroupModel.findOne(filter).session(session)
		if(!moduleGroup) throw appError( 'no moduleGroup found')

		moduleGroup.set(filteredBody)
		await moduleGroup.validate() 								// validate first
		await moduleGroup.save({ session })


		const [audit] = await AuditModel.create([{
			performedBy: updatedBy,
			belongsTo: moduleGroup._id.toString(),
			entity: ModelCollection.ModuleGroup,
			action: AuditAction.UPDATE,
			ipAddress: req.ip!,
			reason: filteredBody?.reason,
			details: filteredBody.details
		}], { session })
    if(!audit) throw appError('audit creation failed', 500)


		res.status(200).json({
			status: 'success',
			data: moduleGroup,
		})
	})
})

// DELETE 	/api/module-groups/:moduleGroupId
export const deleteById = catchAsync<{ moduleGroupId: string }, IApiResponse<IModuleGroupDocument>, IModuleGroupDelete, IQuery>(async (req, res, next) => {
	const { moduleGroupId } = req.params;
	if(!isValidObjectId(moduleGroupId)) return next(appError('Not valid ObjectId'))

	const reason = req.body?.reason
	const details = req.body?.details

	const deletedBy = req.session?.userId
	if(!deletedBy) return next(appError('you are not logged in user', 404))

	const databaseConnection = await getDatabaseConnection(req)
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)
	const AuditModel = getAuditModel(databaseConnection)

	// const filteredBody = {
	// 	deletedBy,
	// 	isDeleted: true,
	// }

	// const moduleGroup = await ModuleGroupModel.findByIdAndDelete(moduleGroupId)
	// const moduleGroup = await ModuleGroupModel.findByIdAndUpdate(moduleGroupId, filteredBody, { new: true, runValidators: true })
	// if (!moduleGroup) return next(appError( 'no moduleGroup found'))


	const filter = { _id: moduleGroupId, isDeleted: { $ne: true } }

	await runInTransaction(databaseConnection, async (session) => {

		const moduleGroup = await ModuleGroupModel.findOne(filter).session(session)
		if(!moduleGroup) throw appError( 'no moduleGroup found')

		await moduleGroup.softDelete(deletedBy, { session })

		const [audit] = await AuditModel.create([{
			performedBy: deletedBy,
			belongsTo: moduleGroup._id.toString(),
			entity: ModelCollection.ModuleGroup,
			action: AuditAction.DELETE,
			ipAddress: req.ip!,
			reason,
			details,
		}], { session })
	  if(!audit) throw appError('audit creation failed', 500)

		res.status(200).json({
			status: 'success',
			message: 'document deleted successfully',
		})
	})
})






// PATCH 	/api/module-groups/:moduleGroupId/restore
export const restoreById = catchAsync<{ moduleGroupId: string }, IApiResponse<IModuleGroupDocument>, IModuleGroupRestore, IQuery>( async (req, res, next) => {
	const { moduleGroupId } = req.params
	if(!isValidObjectId(moduleGroupId)) return next(appError('Not valid ObjectId'))

	const restoredBy = req.session?.userId
	if(!restoredBy) return next(appError('you are not logged in user', 404))

	const databaseConnection = await getDatabaseConnection(req)
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)
	const AuditModel = getAuditModel(databaseConnection)

	const reason = req.body?.reason
	const details = req.body?.details

	await runInTransaction(databaseConnection, async (session) => {
		const filter = { _id: moduleGroupId, isDeleted: true }
		
		const moduleGroup = await ModuleGroupModel.findOne(filter).session(session)
		if(!moduleGroup) throw appError( 'no moduleGroup found')

		await moduleGroup.softRestore(restoredBy, { session })
		
		const [audit] = await AuditModel.create([{
			performedBy: restoredBy,
			belongsTo: moduleGroup._id.toString(),
			entity: ModelCollection.ModuleGroup,
			action: AuditAction.RESTORE,
			ipAddress: req.ip!,
			reason,
			details,
		}], { session })
		if(!audit) throw appError('audit creation failed', 500)
		
		res.status(200).json({
			status: 'success',
			message: 'document restored successfully'
		})
	})
})

// POST 	/api/module-groups/bulk
export const bulkCreate = catchAsync<{}, IApiResponse<IModuleGroupDocument[]>, IModuleGroupBulkCreate, IQuery>(async (req, res, next) => {
	const body = Array.isArray(req.body) ? req.body : [req.body]
	if(!body.length) return next(appError('payload body is empty', 404)	)

	const createdBy = req.session?.userId
	if(!createdBy) return next(appError('you are not logged in user', 404))

	const databaseConnection = await getDatabaseConnection(req)
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)
	const AuditModel = getAuditModel(databaseConnection)

	const now = new Date()
	const docsToInsert = body.map( body => ({ ...body, createdBy, createdAt: now })) 	

	// Validation Type-1: Memory validation outside of database
	// Step-1: validate before insert to reduce session transaction on validation error
	await Promise.all(docsToInsert.map( body => {
		const doc = new ModuleGroupModel(body)
		return doc.validate()
	}))



	// Step-2: perform insertMany inside a transaction
	const insertedDocs = await runInTransaction(databaseConnection, async (session) => {

		const docs: IModuleGroupDocument[] = []

		for (let i = 0; i < docsToInsert.length; i += config.defaultBatchSize) {

			const batch = docsToInsert.slice(i, i + config.defaultBatchSize)

			// insertMany respects the session and will be part of the transaction
			// it will also run mongoose validation only if you pass instances or you validated earlier (we did)
			const inserted = await ModuleGroupModel.insertMany(batch, { session })
			// insertMany returns plain docs (not mongoose documents) depending on options; to be safe we push inserted

			docs.push(...(inserted as IModuleGroupDocument[]))
		}

		// CREATE AUDIT LOGS 
    const auditDocs = docs.map(doc => ({
      performedBy: createdBy,
      belongsTo: doc._id.toString(),
      entity: ModelCollection.ModuleGroup,
      action: AuditAction.CREATE,
      ipAddress: req.ip!,
      reason: null,
      details: null,
      createdAt: now,
    }))

    const auditResult = await AuditModel.insertMany(auditDocs, { session })
    if(!auditResult.length) throw appError('Audit creation failed', 500)

		return docs
	})

	res.status(201).json({
		status: 'success',
		count: insertedDocs.length,
		data: insertedDocs,
	})
})

// PATCH 	/api/module-groups/bulk
export const bulkUpdate = catchAsync<{}, IApiResponse<IModuleGroupDocument[]>, IModuleGroupBulkUpdate, IQuery>(async (req, res, next) => {
	const updatedBy = req.session?.userId
	if(!updatedBy) return next(appError('you are not logged in user', 404))

	const filteredBody = req.body
	if(!Array.isArray(filteredBody) || !filteredBody.length) return next(appError('body must be array object', 400))

	// Check valid ObjectId first
	if(!filteredBody.every( item => isValidObjectId( item.id))) return next(appError('Invalid id in payload', 400))


	const databaseConnection = await getDatabaseConnection(req)
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)
	const AuditModel = getAuditModel(databaseConnection)

	// // method-1: without session
	// const moduleGroups = await ModuleGroupModel.bulkWrite(ops, { ordered: true });


	const moduleGroups = await runInTransaction(databaseConnection, async (session) => {

		// STEP 1: Load existing docs 	: Any DB read that participates in a transaction must use .session(session)
		const existingDocs = await ModuleGroupModel.find({ _id: { $in: filteredBody.map(i => i.id) }, isDeleted: { $ne: true } }).session(session)

		// STEP 2: Map for fast lookup
		const docMap = new Map( existingDocs.map(doc => [doc._id.toString(), doc]))

		// STEP 3: Apply updates + validate
		await Promise.all( filteredBody.map(async ({ id, data }) => {
			const doc = docMap.get(id)
			if (!doc) throw appError(`ModuleGroup ${id} not found`, 404)

			doc.set({
				...data,
				updatedBy,
				isUpdated: true,
				updatedAt: new Date(),
			})

			// Validation Type-2: Existing Docs validation inside transaction
			await doc.validate() 		// THIS runs schema validators
		}))


		// single source of truth
		const moduleGroupOps = existingDocs.map( (doc) => ({
			updateOne: {
				filter: { _id: doc._id, },
				update: { $set: doc.toObject() },
			}
		}))

		// const moduleGroupOps = filteredBody.map( (u) => ({
		// 	updateOne: {
		// 		filter: { 
		// 			_id: u.id,
		// 			isDeleted: { $ne: true },   // fo soft delete
		// 		},
		// 		update: { 
		// 			$set: { 
		// 				...u.data, 
		// 				updatedBy,
		// 				isUpdated: true,
		// 				updatedAt: new Date() 
		// 			} 
		// 		},
		// 		upsert: false, 						// upsert: true 	=> update if exists, else insert
		// 		// runValidators: true,  	// runValidators not works on bulk* function instead used updateOne
		// 	}
		// }));

		const auditOps = filteredBody.map(({ id, data: { reason, details } }) => ({
			insertOne: {
				document: {
					performedBy: updatedBy,
					belongsTo: id,
					entity: ModelCollection.ModuleGroup,
					action: AuditAction.UPDATE,
					ipAddress: req.ip!,
					reason,
					details,
					createdAt: new Date(),
				}
			}
		}))

		// method-2: with session
    const moduleGroupResult = await ModuleGroupModel.bulkWrite(moduleGroupOps, { session, ordered: true,  })
		if(!moduleGroupResult.modifiedCount) throw appError('No documents updated', 404)

		const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: true })
		if(!auditResult.insertedCount) throw appError('No audit created', 404)

		return  moduleGroupResult 
	})


	const isFound = moduleGroups.modifiedCount
	const statusCode = isFound ? 201 : 404

	res.status(statusCode).json({
		status: isFound ? 'success' : 'failed',
		message: isFound ? 'ModuleGroup updated successfully' : 'ModuleGroup not found',
		count: isFound,
	})
})

// DELETE 	/api/module-groups/bulk
export const bulkDelete = catchAsync<{}, IApiResponse<IModuleGroupDocument>, IModuleGroupBulkDelete, IQuery>(async (req, res, next) => {
	const deletedBy = req.session?.userId
	if(!deletedBy) return next(appError('you are not logged in user', 404))

	const filteredBody = req.body
	if(!Array.isArray(filteredBody) || !filteredBody.length) return next(appError('body must be array object', 400))

	// Check valid ObjectId first
	if(!filteredBody.every( item => isValidObjectId(item.id))) return next(appError('Invalid id in payload', 400))

	const databaseConnection = await getDatabaseConnection(req)
	const ModuleGroupModel = getModuleGroupModel(databaseConnection)
	const AuditModel = getAuditModel(databaseConnection)

	const deleteOps = filteredBody.map( (u) => ({
		updateOne: {
			filter: { _id: u.id, isDeleted: false, },
			update: { 
				$set: { 
					isDeleted: true, 
					deletedBy,
					deletedAt: new Date(),
					isRestored: false,
				} , 
				$unset: {
					restoredAt: 1,
					restoredBy: 1,
				}
			}
		}
	}))

	// Method-1: without session
	// const moduleGroups = await ModuleGroupModel.bulkWrite(ops) 														// soft delete

	const auditOps = filteredBody.map(({ id, data: { reason, details }}) => ({
		insertOne: {
			document: {
				performedBy: deletedBy,
				belongsTo: id,
				entity: ModelCollection.ModuleGroup,
				action: AuditAction.DELETE,
				ipAddress: req.ip!,
				reason,
				details,
				createdAt: new Date(),
			}
		}
	}))

	// Method: with session
	const moduleGroups = await runInTransaction(databaseConnection, async (session) => { 			// soft delete 
		const deleteResult = await ModuleGroupModel.bulkWrite(deleteOps, { session, ordered: false })
		if(!deleteResult.modifiedCount) throw appError('No documents deleted', 404)

		if(deleteResult.modifiedCount) {
			const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: false })
			if(!auditResult.insertedCount) throw appError('No audit created', 404)
		}

		return deleteResult 
	})

	// await ModuleGroupModel.deleteMany({ _id: { $in: ids } }) 	// hard delete

	const isFound = moduleGroups.modifiedCount
	const statusCode = isFound ? 200 : 404

	res.status(statusCode).json({
		status: isFound ? 'success' : 'failed',
		message: isFound ? 'ModuleGroup deleted successfully' : 'ModuleGroup not found',
		count: isFound,
		// data: moduleGroups,
	})
})

// PATCH 		/api/module-groups/bulk/restore
export const bulkRestore = catchAsync<{}, IApiResponse<IModuleGroupDocument>, IModuleGroupBulkRestore, IQuery >(async (req, res, next) => {
  const restoredBy = req.session?.userId
  if (!restoredBy) return next(appError('you are not logged in user', 401))

  const payload = req.body
  if (!Array.isArray(payload) || payload.length === 0) return next(appError('body must be a non-empty array', 400))

  if (!payload.every(item => isValidObjectId(item.id))) return next(appError('Invalid id in payload', 400))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleGroupModel = getModuleGroupModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const restoredCount = await runInTransaction(databaseConnection, async (session) => {

    const ids = payload.map(item => item.id)

		const result = await ModuleGroupModel.updateMany(
			{ _id: { $in: ids }, isDeleted: true },
			{
				$set: {
					isDeleted: false,
					isRestored: true,
					restoredAt: new Date(),
					restoredBy,
				},
				$unset: {
					deletedAt: 1,
					deletedBy: 1,
				}
			},
			{ session }
		)
		if(result.modifiedCount === 0) throw appError('No deleted documents found', 404)


    const auditDocs = payload.map(item => ({
      performedBy: restoredBy,
      belongsTo: item.id,
      entity: ModelCollection.ModuleGroup,
      action: AuditAction.RESTORE,
      ipAddress: req.ip!,
      reason: item.data?.reason,
      details: item.data?.details,
      createdAt: new Date(),
    }))

    const auditResult = await AuditModel.insertMany(auditDocs, { session })
    if(!auditResult.length) throw appError('Audit creation failed', 500)

    return payload.length
  })

  res.status(200).json({
    status: 'success',
    message: `${restoredCount} document(s) restored successfully`,
    count: restoredCount,
  })
})



