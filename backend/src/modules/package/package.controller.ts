// src/modules/package/package.controller.ts
import { Types } from 'mongoose'
import { isValidObjectId } from 'mongoose'
import type { IApiResponse } from '@/shared/types/common.type'
import { runInTransaction, getDatabaseConnection, apiFeatures, IQuery } from '@/infrastructure/database'
import { config } from '@/config'
import { catchAsync, appError } from '@/shared/errors'
import { getAuditModel, AuditAction  } from '@/modules/audit'
import { ModelCollection } from '@/constants'

import { 
  IPackageBulkCreate, 
  IPackageBulkDelete, 
  IPackageBulkRestore, 
  IPackageBulkUpdate, 
  IPackageCreate, 
  IPackageDelete, 
  IPackageRestore, 
  IPackageUpdate,
  IPackageFeatureAdd,
  IPackageFeatureRemove,
  IPackageFeaturesSet,
  IPackagePricingAdd,
  IPackagePricingRemove,
  IPackagePricingToggle,
  IPackagePricingSet
} from './package.validator'
import * as packageDto from './package.dto'
import { getPackageModel } from './package.model'
import { IPackageDocument } from './package.type'




// GET /api/packages
export const getAll = catchAsync<{}, IApiResponse<IPackageDocument[]>, any, IQuery>(async (req, res, next) => {
  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)

  const filter = { isDeleted: { $ne: true } }
  const { query, total } = await apiFeatures<IPackageDocument>(PackageModel, req.query, filter)
  
  // Populate references
  query.populate('role', 'name description')
       .populate('createdBy', 'name email')
       .populate('updatedBy', 'name email')
  
  const packages = await query

  res.status(200).json({
    status: 'success',
    count: packages.length,
    total,
    data: packages,
  })
})

// POST /api/packages
export const create = catchAsync<{}, IApiResponse<IPackageDocument>, IPackageCreate, IQuery>(async (req, res, next) => {
  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterCreateBody(req.body)

  // Check for duplicate package (name + type combination)
  const existingPackage = await PackageModel.findOne({
    name: filteredBody.name,
    type: filteredBody.type,
    isDeleted: { $ne: true }
  })

  if (existingPackage) {
    return next(appError('Package with this name and type already exists', 400))
  }

  await runInTransaction(databaseConnection, async (session) => {
    const [pkg] = await PackageModel.create([{
      ...filteredBody,
      createdBy,
      createdAt: new Date(),
    }], { session })
    
    if (!pkg) throw appError('Package creation failed', 500)
    
    const [audit] = await AuditModel.create([{
      performedBy: createdBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.CREATE,
      ipAddress: req.ip!,
      reason: filteredBody.reason,
      details: filteredBody.details,
    }], { session })
    
    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('createdBy', 'name email')

    res.status(201).json({
      status: 'success',
      data: pkg,
    })
  })
})

// GET /api/packages/:packageId
export const getById = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, void, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)

  const pkg = await PackageModel.findOne({ 
    _id: packageId, 
    isDeleted: { $ne: true } 
  })
  .populate('role', 'name description modules')
  .populate('createdBy', 'name email')
  .populate('updatedBy', 'name email')
  .populate('deletedBy', 'name email')
  .populate('restoredBy', 'name email')

  if (!pkg) return next(appError("Package not found", 404))

  res.status(200).json({
    status: 'success',
    data: pkg,
  })
})

// PATCH /api/packages/:packageId
export const updateById = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackageUpdate, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterUpdateBody(req.body)
  
  // Check for duplicate package if name or type is being updated
  if (filteredBody.name || filteredBody.type) {
    const existingPackage = await PackageModel.findOne({
      _id: { $ne: packageId },
      name: filteredBody.name || { $exists: true },
      type: filteredBody.type || { $exists: true },
      isDeleted: { $ne: true }
    })
    
    if (existingPackage) {
      return next(appError('Package with this name and type combination already exists', 400))
    }
  }

  filteredBody.updatedBy = updatedBy
  filteredBody.isUpdated = true
  filteredBody.updatedAt = new Date()

  const filter = { _id: packageId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne(filter).session(session)
    if (!pkg) throw appError('No package found', 404)

    pkg.set(filteredBody)
    await pkg.validate()
    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})

// DELETE /api/packages/:packageId
export const deleteById = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackageDelete, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const deletedBy = req.session?.userId
  if (!deletedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterDeleteBody(req.body)
  const filter = { _id: packageId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne(filter).session(session)
    if (!pkg) throw appError('No package found', 404)

    // Check if package is assigned to any subscriptions before deleting
    // You might want to add this check depending on your requirements
    // const SubscriptionModel = getSubscriptionModel(databaseConnection)
    // const subscriptionCount = await SubscriptionModel.countDocuments({ package: packageId, isDeleted: { $ne: true } })
    // if (subscriptionCount > 0) {
    //   throw appError('Cannot delete package that has active subscriptions', 400)
    // }

    await pkg.softDelete(deletedBy, { session })

    const [audit] = await AuditModel.create([{
      performedBy: deletedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.DELETE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    res.status(200).json({
      status: 'success',
      message: 'Package deleted successfully',
    })
  })
})

// PATCH /api/packages/:packageId/restore
export const restoreById = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackageRestore, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const restoredBy = req.session?.userId
  if (!restoredBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterRestoreBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const filter = { _id: packageId, isDeleted: true }
    
    const pkg = await PackageModel.findOne(filter).session(session)
    if (!pkg) throw appError('No deleted package found', 404)

    await pkg.softRestore(restoredBy, { session })
    
    const [audit] = await AuditModel.create([{
      performedBy: restoredBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.RESTORE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)
    
    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('restoredBy', 'name email')

    res.status(200).json({
      status: 'success',
      message: 'Package restored successfully',
      data: pkg,
    })
  })
})

// Bulk Operations

// POST /api/packages/bulk
export const bulkCreate = catchAsync<{}, IApiResponse<IPackageDocument[]>, IPackageBulkCreate, IQuery>(async (req, res, next) => {
  const body = Array.isArray(req.body) ? req.body : [req.body]
  if (!body.length) return next(appError('Payload body is empty', 400))

  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const now = new Date()
  const docsToInsert = body.map(item => ({ 
    ...packageDto.filterCreateBody(item), 
    createdBy, 
    createdAt: now 
  }))

  // Check for duplicates before insert
  const packageCombinations = docsToInsert.map(doc => `${doc.name}-${doc.type}`)
  const existingPackages = await PackageModel.find({
    $or: docsToInsert.map(doc => ({
      name: doc.name,
      type: doc.type
    })),
    isDeleted: { $ne: true }
  })

  if (existingPackages.length > 0) {
    const existingCombinations = existingPackages.map(pkg => `${pkg.name}-${pkg.type}`).join(', ')
    return next(appError(`Some packages already exist: ${existingCombinations}`, 400))
  }

  // Validate before insert
  await Promise.all(docsToInsert.map(item => {
    const doc = new PackageModel(item)
    return doc.validate()
  }))

  const insertedDocs = await runInTransaction(databaseConnection, async (session) => {
    const docs: IPackageDocument[] = []

    for (let i = 0; i < docsToInsert.length; i += config.defaultBatchSize) {
      const batch = docsToInsert.slice(i, i + config.defaultBatchSize)
      const inserted = await PackageModel.insertMany(batch, { session })
      docs.push(...(inserted as IPackageDocument[]))
    }

    // Create audit logs
    const auditDocs = docs.map(doc => ({
      performedBy: createdBy,
      belongsTo: doc._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.CREATE,
      ipAddress: req.ip!,
      reason: null,
      details: null,
      createdAt: now,
    }))

    const auditResult = await AuditModel.insertMany(auditDocs, { session })
    if (!auditResult.length) throw appError('Audit creation failed', 500)

    return docs
  })

  res.status(201).json({
    status: 'success',
    count: insertedDocs.length,
    data: insertedDocs,
  })
})

// PATCH /api/packages/bulk
export const bulkUpdate = catchAsync<{}, IApiResponse<IPackageDocument[]>, IPackageBulkUpdate, IQuery>(async (req, res, next) => {
  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const filteredBody = req.body
  if (!Array.isArray(filteredBody) || !filteredBody.length) {
    return next(appError('Body must be array object', 400))
  }

  // Check valid ObjectId first
  if (!filteredBody.every(item => isValidObjectId(item.id))) {
    return next(appError('Invalid id in payload', 400))
  }

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const result = await runInTransaction(databaseConnection, async (session) => {
    // Load existing docs
    const existingDocs = await PackageModel.find({ 
      _id: { $in: filteredBody.map(i => i.id) }, 
      isDeleted: { $ne: true } 
    }).session(session)

    const docMap = new Map(existingDocs.map(doc => [doc._id.toString(), doc]))

    // Check for duplicate packages if names/types are being updated
    const nameTypeUpdates = filteredBody.filter(item => item.data.name || item.data.type)
    if (nameTypeUpdates.length > 0) {
      const updateCombinations = nameTypeUpdates.map(item => ({
        name: item.data.name!,
        type: item.data.type!
      }))

      const existingPackages = await PackageModel.find({
        $or: updateCombinations,
        _id: { $nin: filteredBody.map(i => i.id) },
        isDeleted: { $ne: true }
      }).session(session)
      
      if (existingPackages.length > 0) {
        const duplicateCombinations = existingPackages.map(pkg => `${pkg.name}-${pkg.type}`).join(', ')
        throw appError(`Duplicate packages found: ${duplicateCombinations}`, 400)
      }
    }

    // Apply updates and validate
    await Promise.all(filteredBody.map(async ({ id, data }) => {
      const doc = docMap.get(id)
      if (!doc) throw appError(`Package ${id} not found`, 404)

      const updateData = packageDto.filterUpdateBody(data)
      doc.set({
        ...updateData,
        updatedBy,
        isUpdated: true,
        updatedAt: new Date(),
      })

      await doc.validate()
    }))

    // Prepare bulk write operations
    const packageOps = existingDocs.map(doc => ({
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: doc.toObject() },
      }
    }))

    const auditOps = filteredBody.map(({ id, data }) => ({
      insertOne: {
        document: {
          performedBy: updatedBy,
          belongsTo: id,
          entity: ModelCollection.Package,
          action: AuditAction.UPDATE,
          ipAddress: req.ip!,
          reason: data?.reason,
          details: data?.details,
          createdAt: new Date(),
        }
      }
    }))

    const packageResult = await PackageModel.bulkWrite(packageOps, { session, ordered: true })
    if (!packageResult.modifiedCount) throw appError('No documents updated', 404)

    const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: true })
    if (!auditResult.insertedCount) throw appError('No audit created', 404)

    return packageResult
  })

  res.status(200).json({
    status: 'success',
    message: `${result.modifiedCount} package(s) updated successfully`,
    count: result.modifiedCount,
  })
})

// DELETE /api/packages/bulk
export const bulkDelete = catchAsync<{}, IApiResponse<IPackageDocument>, IPackageBulkDelete, IQuery>(async (req, res, next) => {
  const deletedBy = req.session?.userId
  if (!deletedBy) return next(appError('Not authenticated', 401))

  const filteredBody = req.body
  if (!Array.isArray(filteredBody) || !filteredBody.length) {
    return next(appError('Body must be array object', 400))
  }

  // Check valid ObjectId first
  if (!filteredBody.every(item => isValidObjectId(item.id))) {
    return next(appError('Invalid id in payload', 400))
  }

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const deleteOps = filteredBody.map(item => ({
    updateOne: {
      filter: { 
        _id: item.id, 
        isDeleted: false,
      },
      update: { 
        $set: { 
          isDeleted: true, 
          deletedBy,
          deletedAt: new Date(),
          isRestored: false,
        }, 
        $unset: {
          restoredAt: 1,
          restoredBy: 1,
        }
      }
    }
  }))

  const auditOps = filteredBody.map(({ id, data }) => ({
    insertOne: {
      document: {
        performedBy: deletedBy,
        belongsTo: id,
        entity: ModelCollection.Package,
        action: AuditAction.DELETE,
        ipAddress: req.ip!,
        reason: data?.reason,
        details: data?.details,
        createdAt: new Date(),
      }
    }
  }))

  const result = await runInTransaction(databaseConnection, async (session) => {
    const deleteResult = await PackageModel.bulkWrite(deleteOps, { session, ordered: false })
    if (!deleteResult.modifiedCount) throw appError('No documents deleted', 404)

    if (deleteResult.modifiedCount) {
      const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: false })
      if (!auditResult.insertedCount) throw appError('No audit created', 404)
    }

    return deleteResult
  })

  res.status(200).json({
    status: 'success',
    message: `${result.modifiedCount} package(s) deleted successfully`,
    count: result.modifiedCount,
  })
})

// PATCH /api/packages/bulk/restore
export const bulkRestore = catchAsync<{}, IApiResponse<IPackageDocument>, IPackageBulkRestore, IQuery>(async (req, res, next) => {
  const restoredBy = req.session?.userId
  if (!restoredBy) return next(appError('Not authenticated', 401))

  const payload = req.body
  if (!Array.isArray(payload) || payload.length === 0) {
    return next(appError('Body must be a non-empty array', 400))
  }

  if (!payload.every(item => isValidObjectId(item.id))) {
    return next(appError('Invalid id in payload', 400))
  }

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const restoredCount = await runInTransaction(databaseConnection, async (session) => {
    const ids = payload.map(item => item.id)

    const result = await PackageModel.updateMany(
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

    if (result.modifiedCount === 0) throw appError('No deleted packages found', 404)

    const auditDocs = payload.map(item => ({
      performedBy: restoredBy,
      belongsTo: item.id,
      entity: ModelCollection.Package,
      action: AuditAction.RESTORE,
      ipAddress: req.ip!,
      reason: item.data?.reason,
      details: item.data?.details,
      createdAt: new Date(),
    }))

    const auditResult = await AuditModel.insertMany(auditDocs, { session })
    if (!auditResult.length) throw appError('Audit creation failed', 500)

    return result.modifiedCount
  })

  res.status(200).json({
    status: 'success',
    message: `${restoredCount} package(s) restored successfully`,
    count: restoredCount,
  })
})

// Feature Management Operations

// POST /api/packages/:packageId/add-feature
export const addFeature = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackageFeatureAdd, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterFeatureAddBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne({ 
      _id: packageId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!pkg) throw appError('Package not found', 404)

    // Check if feature already exists (case-insensitive)
    const featureExists = pkg.features.some(
      feature => feature.toLowerCase() === filteredBody.feature.toLowerCase()
    )

    if (featureExists) {
      throw appError('Feature already exists in this package', 400)
    }

    // Add feature
    pkg.features.push(filteredBody.feature)
    pkg.updatedBy = new Types.ObjectId(updatedBy) // Update updatedBy
    pkg.isUpdated = true
    pkg.updatedAt = new Date()

    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Added feature "${filteredBody.feature}" to package`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})

// DELETE /api/packages/:packageId/remove-feature
export const removeFeature = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackageFeatureRemove, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterFeatureRemoveBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne({ 
      _id: packageId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!pkg) throw appError('Package not found', 404)

    // Find feature (case-insensitive)
    const featureIndex = pkg.features.findIndex(
      feature => feature.toLowerCase() === filteredBody.feature.toLowerCase()
    )

    if (featureIndex === -1) {
      throw appError('Feature not found in package', 404)
    }

    // Remove feature
    pkg.features.splice(featureIndex, 1)
    pkg.updatedBy = new Types.ObjectId(updatedBy) // Update updatedBy
    pkg.isUpdated = true
    pkg.updatedAt = new Date()

    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Removed feature "${filteredBody.feature}" from package`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})

// POST /api/packages/:packageId/set-features
export const setFeatures = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackageFeaturesSet, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterFeaturesSetBody(req.body)

  if (!Array.isArray(filteredBody.features)) {
    return next(appError('features must be an array', 400))
  }

  // Remove duplicates (case-insensitive)
  const uniqueFeatures = filteredBody.features.filter((feature: string, index: number, self: string[]) =>
    index === self.findIndex(f => f.toLowerCase() === feature.toLowerCase())
  )

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne({ 
      _id: packageId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!pkg) throw appError('Package not found', 404)

    // Set features
    pkg.features = uniqueFeatures
    pkg.updatedBy = new Types.ObjectId(updatedBy) // Update updatedBy
    pkg.isUpdated = true
    pkg.updatedAt = new Date()

    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Set ${uniqueFeatures.length} features for package`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})

// Pricing Option Management Operations

// POST /api/packages/:packageId/add-pricing
export const addPricingOption = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackagePricingAdd, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterPricingAddBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne({ 
      _id: packageId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!pkg) throw appError('Package not found', 404)

    // Check if pricing option with same duration already exists
    const pricingExists = pkg.pricingOptions.some(
      option => option.durationInMonth === filteredBody.pricingOption.durationInMonth
    )

    if (pricingExists) {
      throw appError('Pricing option with this duration already exists', 400)
    }

    // Add pricing option
    pkg.pricingOptions.push(filteredBody.pricingOption)
    pkg.updatedBy = new Types.ObjectId(updatedBy) // Update updatedBy
    pkg.isUpdated = true
    pkg.updatedAt = new Date()

    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Added pricing option for ${filteredBody.pricingOption.durationInMonth} months`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})

// DELETE /api/packages/:packageId/remove-pricing
export const removePricingOption = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackagePricingRemove, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterPricingRemoveBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne({ 
      _id: packageId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!pkg) throw appError('Package not found', 404)

    // Find pricing option by duration
    const pricingIndex = pkg.pricingOptions.findIndex(
      option => option.durationInMonth === filteredBody.durationInMonth
    )

    if (pricingIndex === -1) {
      throw appError('Pricing option not found', 404)
    }

    // Remove pricing option
    pkg.pricingOptions.splice(pricingIndex, 1)
    pkg.updatedBy = new Types.ObjectId(updatedBy) // Update updatedBy
    pkg.isUpdated = true
    pkg.updatedAt = new Date()

    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Removed pricing option for ${filteredBody.durationInMonth} months`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})

// PATCH /api/packages/:packageId/toggle-pricing
export const togglePricingOption = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackagePricingToggle, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterPricingToggleBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne({ 
      _id: packageId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!pkg) throw appError('Package not found', 404)

    // Find pricing option by duration
    const pricingIndex = pkg.pricingOptions.findIndex(
      option => option.durationInMonth === filteredBody.pricingOption.durationInMonth
    )

    let action = ''
    
    if (pricingIndex === -1) {
      // Add pricing option
      pkg.pricingOptions.push(filteredBody.pricingOption)
      action = 'Added'
    } else {
      // Update existing pricing option
      pkg.pricingOptions[pricingIndex] = filteredBody.pricingOption
      action = 'Updated'
    }

    pkg.updatedBy = new Types.ObjectId(updatedBy) // Update updatedBy
    pkg.isUpdated = true
    pkg.updatedAt = new Date()

    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `${action} pricing option for ${filteredBody.pricingOption.durationInMonth} months`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})

// POST /api/packages/:packageId/set-pricing
export const setPricingOptions = catchAsync<{ packageId: string }, IApiResponse<IPackageDocument>, IPackagePricingSet, IQuery>(async (req, res, next) => {
  const { packageId } = req.params
  if (!isValidObjectId(packageId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const PackageModel = getPackageModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = packageDto.filterPricingSetBody(req.body)

  if (!Array.isArray(filteredBody.pricingOptions)) {
    return next(appError('pricingOptions must be an array', 400))
  }

  // Remove duplicates by duration
  const uniquePricingOptions = filteredBody.pricingOptions.filter((option: any, index: number, self: any) =>
    index === self.findIndex( (o: any) => o.durationInMonth === option.durationInMonth)
  )

  await runInTransaction(databaseConnection, async (session) => {
    const pkg = await PackageModel.findOne({ 
      _id: packageId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!pkg) throw appError('Package not found', 404)

    // Set pricing options
    pkg.pricingOptions = uniquePricingOptions
    pkg.updatedBy = new Types.ObjectId(updatedBy) // Update updatedBy
    pkg.isUpdated = true
    pkg.updatedAt = new Date()

    await pkg.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: pkg._id.toString(),
      entity: ModelCollection.Package,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Set ${uniquePricingOptions.length} pricing options for package`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await pkg.populate('role', 'name description')
    await pkg.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: pkg,
    })
  })
})