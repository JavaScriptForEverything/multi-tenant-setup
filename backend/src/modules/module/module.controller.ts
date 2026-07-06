// src/modules/module/module.controller.ts
import type { IApiResponse } from '@/shared/types'
import { isValidObjectId } from 'mongoose'
import { runInTransaction, getDatabaseConnection, apiFeatures, IQuery  } from '@/infrastructure/database'
import { appError, catchAsync } from '@/shared/errors'
import { config } from '@/config'
import { ModelCollection } from '@/constants'

import { getAuditModel, AuditAction } from '@/modules/audit'
import { IModuleBulkCreate, IModuleBulkDelete, IModuleBulkRestore, IModuleBulkUpdate, IModuleCreate, IModuleDelete, IModuleRestore, IModuleUpdate } from './module.validator'
import { getModuleModel } from './module.model'
import { IModuleDocument } from './module.type'
import * as moduleDto from './module.dto'


// GET 	/api/modules
export const getAll = catchAsync<{}, IApiResponse<IModuleDocument[]>, any, IQuery>(async (req, res, next) => {
  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)

  const filter = { isDeleted: { $ne: true } } // Fixed: Add isDeleted filter
  const { query, total } = await apiFeatures<IModuleDocument>(ModuleModel, req.query, filter)
  const modules = await query

  res.status(200).json({
    status: 'success',
    total,
    count: modules.length,
    data: modules,
  })
})


// POST 	/api/modules/
export const create = catchAsync<{}, IApiResponse<IModuleDocument>, IModuleCreate, IQuery>(async (req, res, next) => {
  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = moduleDto.filterCreateBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const [module] = await ModuleModel.create([{ // Fixed: Changed from create to create([], { session })
      ...filteredBody,
      createdBy,
      createdAt: new Date(),
    }], { session })
    
    if(!module) throw appError('module creation failed', 500)
    
    const [audit] = await AuditModel.create([{ // Fixed: Changed to array and correct entity
      performedBy: createdBy,
      belongsTo: module._id.toString(),
      entity: ModelCollection.Module, // Fixed: Changed from ModuleGroup to Module
      action: AuditAction.CREATE,
      ipAddress: req.ip!,
      reason: filteredBody.reason,
      details: filteredBody.details,
    }], { session })
    
    if(!audit) throw appError('audit creation failed', 500)

    res.status(201).json({
      status: 'success',
      data: module,
    })
  })
})


// GET 	/api/modules/:moduleId
export const getById = catchAsync<{ moduleId: string }, IApiResponse<IModuleDocument>, void, IQuery >(async (req, res, next) => {
  const { moduleId } = req.params
  if(!isValidObjectId(moduleId)) return next(appError('Not valid ObjectId'))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)

  const module = await ModuleModel.findOne({ _id: moduleId, isDeleted: { $ne: true } }).setOptions({ includeDeleted: false }) // Fixed: Add isDeleted filter
  if(!module) return next(appError("no module found", 404))

  res.status(200).json({
    status: 'success',
    data: module,
  })
})


// PATCH 	/api/modules/:moduleId
export const updateById = catchAsync<{ moduleId: string }, IApiResponse<IModuleDocument>, IModuleUpdate, IQuery>(async (req, res, next) => {
  const { moduleId } = req.params
  if(!isValidObjectId(moduleId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if(!updatedBy) return next(appError('you are not logged in user', 404))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = moduleDto.filterUpdateBody(req.body)
  filteredBody.updatedBy = updatedBy
  filteredBody.isUpdated = true
  filteredBody.updatedAt = new Date()

  const filter = { _id: moduleId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const module = await ModuleModel.findOne(filter).session(session)
    if(!module) throw appError('no module found', 404) // Fixed: Added status code

    module.set(filteredBody)
    await module.validate()
    await module.save({ session })

    const [audit] = await AuditModel.create([{ // Fixed: Changed to array and correct entity
      performedBy: updatedBy,
      belongsTo: module._id.toString(),
      entity: ModelCollection.Module, // Fixed: Changed from ModuleGroup to Module
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody.details
    }], { session })
    
    if(!audit) throw appError('audit creation failed', 500)

    res.status(200).json({
      status: 'success',
      data: module,
    })
  })
})


// DELETE 	/api/modules/:moduleId
export const deleteById = catchAsync<{ moduleId: string }, IApiResponse<IModuleDocument>, IModuleDelete, IQuery>(async (req, res, next) => {
  const { moduleId } = req.params
  if(!isValidObjectId(moduleId)) return next(appError('Not valid ObjectId'))

  const reason = req.body?.reason
  const details = req.body?.details

  const deletedBy = req.session?.userId
  if(!deletedBy) return next(appError('you are not logged in user', 404))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  await runInTransaction(databaseConnection, async (session) => {
    const filter = { _id: moduleId, isDeleted: { $ne: true } }

    const module = await ModuleModel.findOne(filter).session(session)
    if (!module) throw appError('no module found', 404) // Fixed: Added status code

    await module.softDelete(deletedBy, { session })

    const [audit] = await AuditModel.create([{ // Fixed: Changed to array and correct entity
      performedBy: deletedBy,
      belongsTo: module._id.toString(),
      entity: ModelCollection.Module, // Fixed: Changed from ModuleGroup to Module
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


// PATCH 	/api/modules/:moduleId/restore
export const restoreById = catchAsync<{ moduleId: string }, IApiResponse<IModuleDocument>, IModuleRestore, IQuery>(async (req, res, next) => {
  const { moduleId } = req.params
  if(!isValidObjectId(moduleId)) return next(appError('Not valid ObjectId'))

  const restoredBy = req.session?.userId
  if(!restoredBy) return next(appError('you are not logged in user', 404))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

	const reason = req.body?.reason
	const details = req.body?.details

  await runInTransaction(databaseConnection, async (session) => {
    const filter = { _id: moduleId, isDeleted: true }
    
    const module = await ModuleModel.findOne(filter).session(session)
    if(!module) throw appError('no module found', 404)

    await module.softRestore(restoredBy, { session }) // Fixed: Using softRestore method
    
    const [audit] = await AuditModel.create([{ // Fixed: Changed to array and correct entity
      performedBy: restoredBy,
      belongsTo: module._id.toString(),
      entity: ModelCollection.Module, // Fixed: Changed from ModuleGroup to Module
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


// POST 	/api/modules/bulk
export const bulkCreate = catchAsync<{}, IApiResponse<IModuleDocument[]>, IModuleBulkCreate, IQuery>(async (req, res, next) => {
  const body = Array.isArray(req.body) ? req.body : [req.body]
  if(!body.length) return next(appError('payload body is empty', 404))

  const createdBy = req.session?.userId
  if(!createdBy) return next(appError('you are not logged in user', 404))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const now = new Date()
  const docsToInsert = body.map(body => ({ ...body, createdBy, createdAt: now }))

  // Step-1: validate before insert to reduce session transaction on validation error
  await Promise.all(docsToInsert.map(body => {
    const doc = new ModuleModel(body)
    return doc.validate()
  }))

  // Step-2: perform insertMany inside a transaction
  const insertedDocs = await runInTransaction(databaseConnection, async (session) => {
    const docs: IModuleDocument[] = []

    for (let i = 0; i < docsToInsert.length; i += config.defaultBatchSize) {
      const batch = docsToInsert.slice(i, i + config.defaultBatchSize)
      const inserted = await ModuleModel.insertMany(batch, { session })
      docs.push(...(inserted as IModuleDocument[]))
    }

    // CREATE AUDIT LOGS 
    const auditDocs = docs.map(doc => ({
      performedBy: createdBy,
      belongsTo: doc._id.toString(),
      entity: ModelCollection.Module, // Fixed: Changed from ModuleGroup to Module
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


// PATCH 	/api/modules/bulk
export const bulkUpdate = catchAsync<{}, IApiResponse<IModuleDocument[]>, IModuleBulkUpdate, IQuery>(async (req, res, next) => {
  const updatedBy = req.session?.userId
  if(!updatedBy) return next(appError('you are not logged in user', 404))

  const filteredBody = req.body
  if(!Array.isArray(filteredBody) || !filteredBody.length) return next(appError('body must be array object', 400))

  // Check valid ObjectId first
  if(!filteredBody.every(item => isValidObjectId(item.id))) return next(appError('Invalid id in payload', 400))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const result = await runInTransaction(databaseConnection, async (session) => {
    // STEP 1: Load existing docs
    const existingDocs = await ModuleModel.find({ 
      _id: { $in: filteredBody.map(i => i.id) }, 
      isDeleted: { $ne: true } 
    }).session(session)

    // STEP 2: Map for fast lookup
    const docMap = new Map(existingDocs.map(doc => [doc._id.toString(), doc]))

    // STEP 3: Apply updates + validate
    await Promise.all(filteredBody.map(async ({ id, data }) => {
      const doc = docMap.get(id)
      if (!doc) throw appError(`Module ${id} not found`, 404) // Fixed: Changed from ModuleGroup to Module

      doc.set({
        ...data,
        updatedBy,
        isUpdated: true,
        updatedAt: new Date(),
      })

      // Validation Type-2: Existing Docs validation inside transaction
      await doc.validate()
    }))

    // single source of truth
    const moduleOps = existingDocs.map((doc) => ({
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: doc.toObject() },
      }
    }))

    const auditOps = filteredBody.map(({ id, data: { reason, details } }) => ({
      insertOne: {
        document: {
          performedBy: updatedBy,
          belongsTo: id,
          entity: ModelCollection.Module, // Fixed: Changed from ModuleGroup to Module
          action: AuditAction.UPDATE,
          ipAddress: req.ip!,
          reason,
          details,
          createdAt: new Date(),
        }
      }
    }))

    const moduleResult = await ModuleModel.bulkWrite(moduleOps, { session, ordered: true })
    if(!moduleResult.modifiedCount) throw appError('No documents updated', 404)

    const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: true })
    if(!auditResult.insertedCount) throw appError('No audit created', 404)

    return moduleResult
  })

  const isFound = result.modifiedCount
  const statusCode = isFound ? 201 : 404

  res.status(statusCode).json({
    status: isFound ? 'success' : 'failed',
    message: isFound ? 'Module updated successfully' : 'Module not found',
    count: isFound,
  })
})


// DELETE 	/api/modules/bulk
export const bulkDelete = catchAsync<{}, IApiResponse<IModuleDocument>, IModuleBulkDelete, IQuery>(async (req, res, next) => {
  const deletedBy = req.session?.userId
  if(!deletedBy) return next(appError('you are not logged in user', 404))

  const filteredBody = req.body
  if(!Array.isArray(filteredBody) || !filteredBody.length) return next(appError('body must be array object', 400))

  // Check valid ObjectId first
  if(!filteredBody.every(item => isValidObjectId(item.id))) return next(appError('Invalid id in payload', 400))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const deleteOps = filteredBody.map((u) => ({ // Fixed: Renamed from ops to deleteOps
    updateOne: {
      filter: { 
        _id: u.id,
        isDeleted: false, // Fixed: Changed from { $ne: true } to false for consistency
      },
      update: { 
        $set: { 
          isDeleted: true, 
          deletedBy,
          deletedAt: new Date(),
          isRestored: false,
        }, 
        $unset: { // Fixed: Added $unset for restored fields
          restoredAt: 1,
          restoredBy: 1,
        }
      }
    }
  }))

  const auditOps = filteredBody.map(({ id, data: { reason, details }}) => ({
    insertOne: {
      document: {
        performedBy: deletedBy,
        belongsTo: id,
        entity: ModelCollection.Module, // Fixed: Changed from ModuleGroup to Module
        action: AuditAction.DELETE,
        ipAddress: req.ip!,
        reason,
        details,
        createdAt: new Date(),
      }
    }
  }))

  const result = await runInTransaction(databaseConnection, async (session) => {
    const deleteResult = await ModuleModel.bulkWrite(deleteOps, { session, ordered: false })
    if(!deleteResult.modifiedCount) throw appError('No documents deleted', 404)

    if(deleteResult.modifiedCount) {
      const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: false })
      if(!auditResult.insertedCount) throw appError('No audit created', 404)
    }

    return deleteResult
  })

  const isFound = result.modifiedCount
  const statusCode = isFound ? 200 : 404

  res.status(statusCode).json({
    status: isFound ? 'success' : 'failed',
    message: isFound ? 'Module deleted successfully' : 'Module not found',
    count: isFound,
  })
})


// PATCH 		/api/modules/bulk/restore
export const bulkRestore = catchAsync<{}, IApiResponse<IModuleDocument>, IModuleBulkRestore, IQuery>(async (req, res, next) => {
  const restoredBy = req.session?.userId
  if (!restoredBy) return next(appError('you are not logged in user', 401)) // Fixed: Consistent error message

  const payload = req.body
  if (!Array.isArray(payload) || payload.length === 0) return next(appError('body must be a non-empty array', 400))

  if (!payload.every(item => isValidObjectId(item.id))) return next(appError('Invalid id in payload', 400))

  const databaseConnection = await getDatabaseConnection(req)
  const ModuleModel = getModuleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const restoredCount = await runInTransaction(databaseConnection, async (session) => {
    const ids = payload.map(item => item.id)

    const result = await ModuleModel.updateMany(
      { _id: { $in: ids }, isDeleted: true },
      {
        $set: {
          isDeleted: false,
          isRestored: true,
          restoredAt: new Date(),
          restoredBy,
        },
        $unset: {
          deletedAt: 1, // Fixed: Changed from "" to 1
          deletedBy: 1, // Fixed: Changed from "" to 1
        }
      },
      { session }
    )
    
    if(result.modifiedCount === 0) throw appError('No deleted documents found', 404)

    // Audit (bulk)
    const auditDocs = payload.map(item => ({
      performedBy: restoredBy,
      belongsTo: item.id,
      entity: ModelCollection.Module,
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

  const statusCode = restoredCount > 0 ? 200 : 404
  res.status(statusCode).json({
    status: restoredCount > 0 ? 'success' : 'failed',
    message: restoredCount > 0 ? `${restoredCount} document(s) restored successfully` : 'No deleted documents found',
    count: restoredCount
  })
})