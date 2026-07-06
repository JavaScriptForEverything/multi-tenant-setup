// src/modules/role/role.controller.ts
import type { IApiResponse } from '@/shared/types'
import { runInTransaction, getDatabaseConnection, apiFeatures, IQuery } from '@/infrastructure/database'
import { appError, catchAsync } from '@/shared/errors'
import { config } from '@/config'
import { isValidObjectId } from 'mongoose'
import { ModelCollection } from '@/constants'

// domain
import { getAuditModel, AuditAction  } from '@/modules/audit'
import { 
  IRoleBulkCreate, 
  IRoleBulkDelete, 
  IRoleBulkRestore, 
  IRoleBulkUpdate, 
  IRoleCreate, 
  IRoleDelete, 
  IRoleRestore, 
  IRoleUpdate,
  IRoleModuleAdd,
  IRoleModuleRemove,
  IRoleModuleToggle,
  IRoleModulesSet
} from './role.validator'
import * as roleDto from './role.dto'
import { getRoleModel } from './role.model'
import { IRoleDocument } from './role.type'

// GET /api/roles
export const getAll = catchAsync<{}, IApiResponse<IRoleDocument[]>, any, IQuery>(async (req, res, next) => {
  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)

  const filter = { isDeleted: { $ne: true } }
  const { query, total } = await apiFeatures<IRoleDocument>(RoleModel, req.query, filter)
  
  // Populate references
  query.populate('modules.module', 'name title sl')
       .populate('modules.assignedBy', 'name email')
       .populate('createdBy', 'name email')
       .populate('updatedBy', 'name email')
  
  const roles = await query

  res.status(200).json({
    status: 'success',
    count: roles.length,
    total,
    data: roles,
  })
})

// POST /api/roles/
export const create = catchAsync<{}, IApiResponse<IRoleDocument>, IRoleCreate, IQuery>(async (req, res, next) => {
  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterCreateBody(req.body)

  // Check for duplicate role name
  const existingRole = await RoleModel.findOne({ 
    name: filteredBody.name,
    isDeleted: { $ne: true }
  })

  if (existingRole) {
    return next(appError('Role with this name already exists', 400))
  }

  await runInTransaction(databaseConnection, async (session) => {
    const [role] = await RoleModel.create([{
      ...filteredBody,
      createdBy,
      createdAt: new Date(),
    }], { session })
    
    if (!role) throw appError('Role creation failed', 500)
    
    const [audit] = await AuditModel.create([{
      performedBy: createdBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.CREATE,
      ipAddress: req.ip!,
      reason: filteredBody.reason,
      details: filteredBody.details,
    }], { session })
    
    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await role.populate('createdBy', 'name email')

    res.status(201).json({
      status: 'success',
      data: role,
    })
  })
})

// GET /api/roles/:roleId
export const getById = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, void, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)

  const role = await RoleModel.findOne({ 
    _id: roleId, 
    isDeleted: { $ne: true } 
  })
  .populate('modules.module', 'name title sl moduleGroup')
  .populate('modules.assignedBy', 'name email')
  .populate('createdBy', 'name email')
  .populate('updatedBy', 'name email')
  .populate('deletedBy', 'name email')
  .populate('restoredBy', 'name email')

  if (!role) return next(appError("Role not found", 404))

  res.status(200).json({
    status: 'success',
    data: role,
  })
})

// PATCH /api/roles/:roleId
export const updateById = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, IRoleUpdate, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterUpdateBody(req.body)
  
  // Check for duplicate role name if name is being updated
  if (filteredBody.name) {
    const existingRole = await RoleModel.findOne({
      name: filteredBody.name,
      _id: { $ne: roleId },
      isDeleted: { $ne: true }
    })
    
    if (existingRole) {
      return next(appError('Role with this name already exists', 400))
    }
  }

  filteredBody.updatedBy = updatedBy
  filteredBody.isUpdated = true
  filteredBody.updatedAt = new Date()

  const filter = { _id: roleId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const role = await RoleModel.findOne(filter).session(session)
    if (!role) throw appError('No role found', 404)

    role.set(filteredBody)
    await role.validate()
    await role.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await role.populate('updatedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: role,
    })
  })
})

// DELETE /api/roles/:roleId
export const deleteById = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, IRoleDelete, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const deletedBy = req.session?.userId
  if (!deletedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterDeleteBody(req.body)
  const filter = { _id: roleId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const role = await RoleModel.findOne(filter).session(session)
    if (!role) throw appError('No role found', 404)

    // Check if role is assigned to any users before deleting
    // You might want to add this check depending on your requirements
    // const UserModel = getUserModel(databaseConnection)
    // const userCount = await UserModel.countDocuments({ role: roleId, isDeleted: { $ne: true } })
    // if (userCount > 0) {
    //   throw appError('Cannot delete role that is assigned to users', 400)
    // }

    await role.softDelete(deletedBy, { session })

    const [audit] = await AuditModel.create([{
      performedBy: deletedBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.DELETE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    res.status(200).json({
      status: 'success',
      message: 'Role deleted successfully',
    })
  })
})

// PATCH /api/roles/:roleId/restore
export const restoreById = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, IRoleRestore, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const restoredBy = req.session?.userId
  if (!restoredBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterRestoreBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const filter = { _id: roleId, isDeleted: true }
    
    const role = await RoleModel.findOne(filter).session(session)
    if (!role) throw appError('No deleted role found', 404)

    await role.softRestore(restoredBy, { session })
    
    const [audit] = await AuditModel.create([{
      performedBy: restoredBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.RESTORE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)
    
    // Populate response
    await role.populate('restoredBy', 'name email')

    res.status(200).json({
      status: 'success',
      message: 'Role restored successfully',
      data: role,
    })
  })
})

// Bulk Operations

// POST /api/roles/bulk
export const bulkCreate = catchAsync<{}, IApiResponse<IRoleDocument[]>, IRoleBulkCreate, IQuery>(async (req, res, next) => {
  const body = Array.isArray(req.body) ? req.body : [req.body]
  if (!body.length) return next(appError('Payload body is empty', 400))

  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const now = new Date()
  const docsToInsert = body.map(item => ({ 
    ...roleDto.filterCreateBody(item), 
    createdBy, 
    createdAt: now 
  }))

  // Check for duplicates before insert
  const roleNames = docsToInsert.map(doc => doc.name)
  const existingRoles = await RoleModel.find({
    name: { $in: roleNames },
    isDeleted: { $ne: true }
  })

  if (existingRoles.length > 0) {
    const existingNames = existingRoles.map(role => role.name).join(', ')
    return next(appError(`Some roles already exist: ${existingNames}`, 400))
  }

  // Validate before insert
  await Promise.all(docsToInsert.map(item => {
    const doc = new RoleModel(item)
    return doc.validate()
  }))

  const insertedDocs = await runInTransaction(databaseConnection, async (session) => {
    const docs: IRoleDocument[] = []

    for (let i = 0; i < docsToInsert.length; i += config.defaultBatchSize) {
      const batch = docsToInsert.slice(i, i + config.defaultBatchSize)
      const inserted = await RoleModel.insertMany(batch, { session })
      docs.push(...(inserted as IRoleDocument[]))
    }

    // Create audit logs
    const auditDocs = docs.map(doc => ({
      performedBy: createdBy,
      belongsTo: doc._id.toString(),
      entity: ModelCollection.Role,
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

// PATCH /api/roles/bulk
export const bulkUpdate = catchAsync<{}, IApiResponse<IRoleDocument[]>, IRoleBulkUpdate, IQuery>(async (req, res, next) => {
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
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const result = await runInTransaction(databaseConnection, async (session) => {
    // Load existing docs
    const existingDocs = await RoleModel.find({ 
      _id: { $in: filteredBody.map(i => i.id) }, 
      isDeleted: { $ne: true } 
    }).session(session)

    const docMap = new Map(existingDocs.map(doc => [doc._id.toString(), doc]))

    // Check for duplicate names if names are being updated
    const nameUpdates = filteredBody.filter(item => item.data.name)
    if (nameUpdates.length > 0) {
      const updateNames = nameUpdates.map(item => item.data.name!)
      const existingRoles = await RoleModel.find({
        name: { $in: updateNames },
        _id: { $nin: filteredBody.map(i => i.id) },
        isDeleted: { $ne: true }
      }).session(session)
      
      if (existingRoles.length > 0) {
        const duplicateNames = existingRoles.map(role => role.name).join(', ')
        throw appError(`Duplicate role names found: ${duplicateNames}`, 400)
      }
    }

    // Apply updates and validate
    await Promise.all(filteredBody.map(async ({ id, data }) => {
      const doc = docMap.get(id)
      if (!doc) throw appError(`Role ${id} not found`, 404)

      const updateData = roleDto.filterUpdateBody(data)
      doc.set({
        ...updateData,
        updatedBy,
        isUpdated: true,
        updatedAt: new Date(),
      })

      await doc.validate()
    }))

    // Prepare bulk write operations
    const roleOps = existingDocs.map(doc => ({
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
          entity: ModelCollection.Role,
          action: AuditAction.UPDATE,
          ipAddress: req.ip!,
          reason: data?.reason,
          details: data?.details,
          createdAt: new Date(),
        }
      }
    }))

    const roleResult = await RoleModel.bulkWrite(roleOps, { session, ordered: true })
    if (!roleResult.modifiedCount) throw appError('No documents updated', 404)

    const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: true })
    if (!auditResult.insertedCount) throw appError('No audit created', 404)

    return roleResult
  })

  res.status(200).json({
    status: 'success',
    message: `${result.modifiedCount} role(s) updated successfully`,
    count: result.modifiedCount,
  })
})

// DELETE /api/roles/bulk
export const bulkDelete = catchAsync<{}, IApiResponse<IRoleDocument>, IRoleBulkDelete, IQuery>(async (req, res, next) => {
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
  const RoleModel = getRoleModel(databaseConnection)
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
        entity: ModelCollection.Role,
        action: AuditAction.DELETE,
        ipAddress: req.ip!,
        reason: data?.reason,
        details: data?.details,
        createdAt: new Date(),
      }
    }
  }))

  const result = await runInTransaction(databaseConnection, async (session) => {
    const deleteResult = await RoleModel.bulkWrite(deleteOps, { session, ordered: false })
    if (!deleteResult.modifiedCount) throw appError('No documents deleted', 404)

    if (deleteResult.modifiedCount) {
      const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: false })
      if (!auditResult.insertedCount) throw appError('No audit created', 404)
    }

    return deleteResult
  })

  res.status(200).json({
    status: 'success',
    message: `${result.modifiedCount} role(s) deleted successfully`,
    count: result.modifiedCount,
  })
})

// PATCH /api/roles/bulk/restore
export const bulkRestore = catchAsync<{}, IApiResponse<IRoleDocument>, IRoleBulkRestore, IQuery>(async (req, res, next) => {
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
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const restoredCount = await runInTransaction(databaseConnection, async (session) => {
    const ids = payload.map(item => item.id)

    const result = await RoleModel.updateMany(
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

    if (result.modifiedCount === 0) throw appError('No deleted roles found', 404)

    const auditDocs = payload.map(item => ({
      performedBy: restoredBy,
      belongsTo: item.id,
      entity: ModelCollection.Role,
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
    message: `${restoredCount} role(s) restored successfully`,
    count: restoredCount,
  })
})

// Module Management Operations

// POST /api/roles/:roleId/add-module
export const addModule = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, IRoleModuleAdd, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const assignedBy = req.session?.userId
  if (!assignedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterModuleAddBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const role = await RoleModel.findOne({ 
      _id: roleId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!role) throw appError('Role not found', 404)

    // Check if module already exists
    const moduleExists = role.modules.some(
      mod => mod.module.toString() === filteredBody.moduleId
    )

    if (moduleExists) {
      throw appError('Module already assigned to this role', 400)
    }

    // Add module
    role.modules.push({
      module: filteredBody.moduleId as any,
      assignedBy: assignedBy as any,
      assignedAt: new Date(),
    })

    await role.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: assignedBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Added module ${filteredBody.moduleId} to role`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await role.populate('modules.module', 'name title sl')
    await role.populate('modules.assignedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: role,
    })
  })
})

// DELETE /api/roles/:roleId/remove-module
export const removeModule = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, IRoleModuleRemove, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const performedBy = req.session?.userId
  if (!performedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterModuleRemoveBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const role = await RoleModel.findOne({ 
      _id: roleId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!role) throw appError('Role not found', 404)

    // Remove module
    const initialLength = role.modules.length
    role.modules = role.modules.filter(
      mod => mod.module.toString() !== filteredBody.moduleId
    )

    if (role.modules.length === initialLength) {
      throw appError('Module not found in role', 404)
    }

    await role.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: performedBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Removed module ${filteredBody.moduleId} from role`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await role.populate('modules.module', 'name title sl')
    await role.populate('modules.assignedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: role,
    })
  })
})

// PATCH /api/roles/:roleId/toggle-module
export const toggleModule = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, IRoleModuleToggle, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const assignedBy = req.session?.userId
  if (!assignedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterModuleToggleBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const role = await RoleModel.findOne({ 
      _id: roleId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!role) throw appError('Role not found', 404)

    const moduleIndex = role.modules.findIndex(
      mod => mod.module.toString() === filteredBody.moduleId
    )

    let action = ''
    
    if (moduleIndex === -1) {
      // Add module
      role.modules.push({
        module: filteredBody.moduleId as any,
        assignedBy: assignedBy as any,
        assignedAt: new Date(),
      })
      action = 'added'
    } else {
      // Remove module
      role.modules.splice(moduleIndex, 1)
      action = 'removed'
    }

    await role.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: assignedBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `${action} module ${filteredBody.moduleId} from role`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await role.populate('modules.module', 'name title sl')
    await role.populate('modules.assignedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: role,
    })
  })
})

// POST /api/roles/:roleId/set-modules
export const setModules = catchAsync<{ roleId: string }, IApiResponse<IRoleDocument>, IRoleModulesSet, IQuery>(async (req, res, next) => {
  const { roleId } = req.params
  if (!isValidObjectId(roleId)) return next(appError('Not valid ObjectId'))

  const assignedBy = req.session?.userId
  if (!assignedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const RoleModel = getRoleModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = roleDto.filterModulesSetBody(req.body)

  if (!Array.isArray(filteredBody.moduleIds)) {
    return next(appError('moduleIds must be an array', 400))
  }

  // Remove duplicates
  const uniqueModuleIds = [...new Set(filteredBody.moduleIds)]

  await runInTransaction(databaseConnection, async (session) => {
    const role = await RoleModel.findOne({ 
      _id: roleId, 
      isDeleted: { $ne: true } 
    }).session(session)

    if (!role) throw appError('Role not found', 404)

    // Set modules
    role.modules = uniqueModuleIds.map(moduleId => ({
      module: moduleId as any,
      assignedBy: assignedBy as any,
      assignedAt: new Date(),
    }))

    await role.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: assignedBy,
      belongsTo: role._id.toString(),
      entity: ModelCollection.Role,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details || `Set ${uniqueModuleIds.length} modules for role`,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Populate response
    await role.populate('modules.module', 'name title sl')
    await role.populate('modules.assignedBy', 'name email')

    res.status(200).json({
      status: 'success',
      data: role,
    })
  })
})



// import type { IApiResponse } from '@/shared/types/common.type'
// import { getDatabaseConnection } from '@/infrastructure/database/database'
// import { appError, catchAsync } from '@/shared/errors'
// import { apiFeatures } from "@/shared/utils/apiFeatures"
// import { getRoleModel } from '@/modules/role/role.model'
// import { IRoleDocument } from '@/modules/role/role.type'
// import { getUserModel } from '@/modules/user/user.model'
// import { runInTransaction } from '@/infrastructure/database/mongodb.utils'
// import { config } from '@/config'

// // GET /api/roles
// export const getAll = catchAsync(async (req, res, next) => {
//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)

//   const filter = {}
//   const { query, total } = await apiFeatures<IRoleDocument>(RoleModel, req.query, filter)
//   const roles = await query

//   const IApiResponse: IApiResponse<IRoleDocument[]> = {
//     status: 'success',
//     count: roles.length,
//     total,
//     data: roles,
//   }
//   res.status(200).json(IApiResponse)
// })



// // POST /api/roles/
// export const create = catchAsync(async (req, res, next) => {
//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)

//   const filteredBody = req.body
//   filteredBody.createdBy = req.session?.userId

//   const role = await RoleModel.create(filteredBody)
//   if (!role) return next(appError('No role created', 404))

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: role,
//   }
//   res.status(200).json(IApiResponse)
// })



// // GET /api/roles/:roleId
// export const getById = catchAsync(async (req, res, next) => {
//   const { roleId } = req.params
//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)

//   const role = await RoleModel.findById(roleId)
//   if (!role) return next(appError("Role not found", 404))

// 	// await role.populate({
//   //   path: 'modules.assignedBy',
//   //   select: 'name email profilePicture'
//   // })

//   // // Populate module details
//   // await role.populate({
//   //   path: 'modules.module',
//   //   select: 'name title sl'
//   // })

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: role,
//   }
//   res.status(200).json(IApiResponse)
// })

// // PATCH /api/roles/:roleId
// export const updateById = catchAsync(async (req, res, next) => {
//   const { roleId } = req.params
//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)

//   const filteredBody = req.body
//   filteredBody.updatedBy = req.session?.userId

//   const role = await RoleModel.findByIdAndUpdate(roleId, filteredBody, { new: true, runValidators: true })
//   if (!role) return next(appError('Role not found', 404))

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: role,
//   }
//   res.status(200).json(IApiResponse)
// })

// // DELETE /api/roles/:roleId
// export const deleteById = catchAsync(async (req, res, next) => {
//   const { roleId } = req.params
//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)

//   const role = await RoleModel.findByIdAndDelete(roleId)
//   if (!role) return next(appError('Role not found', 404))

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: role,
//   }
//   res.status(204).json(IApiResponse)
// })



// // POST /api/roles/:roleId/add-module
// export const addModule = catchAsync(async (req, res, next) => {
//   const { roleId } = req.params
//   const { moduleId } = req.body
//   const assignedBy = req.session?.userId

//   if (!moduleId) return next(appError('Module ID is required', 400))

//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)
//   const UserModel = getUserModel(databaseConnection)

//   const role = await RoleModel.findByIdAndUpdate(
//     roleId,
//     {
//       $addToSet: {
//         modules: {
//           module: moduleId,
//           assignedBy: assignedBy
//         }
//       }
//     },
//     { new: true, runValidators: true }
//   )
// 	.populate({
//     path: 'modules.module',
//     select: 'name title sl'
//   })
// 	.populate({
//     path: 'modules.assignedBy',
//     select: 'name email profilePicture'
//   })

//   if(!role) return next(appError('Role not found', 404))

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: role,
//   }
//   res.status(200).json(IApiResponse)
// })

// // DELETE /api/roles/:roleId/remove-module
// export const removeModule = catchAsync(async (req, res, next) => {
//   const { roleId } = req.params
//   const { moduleId } = req.body

//   if (!moduleId) return next(appError('Module ID is required', 400))

//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)
//   const UserModel = getUserModel(databaseConnection)

//   const role = await RoleModel.findByIdAndUpdate(
//     roleId,
//     {
//       $pull: {
//         modules: { module: moduleId }
//       }
//     },
//     { new: true }
//   )
// 	.populate({
//     path: 'modules.module',
//     select: 'name title sl'
//   })
// 	.populate({
//     path: 'modules.assignedBy',
//     select: 'name email profilePicture'
//   })

//   if (!role) return next(appError('Role not found', 404))

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: role,
//   }
//   res.status(200).json(IApiResponse)
// })

// // PATCH /api/roles/:roleId/toggle-module
// export const toggleModule = catchAsync(async (req, res, next) => {
//   const { roleId } = req.params
//   const { moduleId } = req.body
//   const assignedBy = req.session?.userId

//   if(!moduleId) return next(appError('Module ID is required', 400))

//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)
//   const UserModel = getUserModel(databaseConnection)

//   // Check if module exists in role
//   const role = await RoleModel.findById(roleId)
//   if(!role) return next(appError('Role not found', 404))

//   const moduleIndex = role.modules.findIndex( mod => mod.module.toString() === moduleId)

//   let updatedRole
//   if (moduleIndex === -1) {
//     // Add module if not exists
//     updatedRole = await RoleModel.findByIdAndUpdate(
//       roleId,
//       {
//         $addToSet: {
//           modules: {
//             module: moduleId,
//             assignedBy: assignedBy
//           }
//         }
//       },
//       { new: true, runValidators: true }
//     )
//   } else {
//     // Remove module if exists
//     updatedRole = await RoleModel.findByIdAndUpdate(
//       roleId,
//       {
//         $pull: {
//           modules: { module: moduleId }
//         }
//       },
//       { new: true }
//     )
//   }

//   // // Populate the result
//   // await updatedRole.populate({
//   //   path: 'modules.module',
//   //   select: 'name title sl'
//   // })
// 	// await updatedRole!.populate({
//   //   path: 'modules.assignedBy',
//   //   select: 'name email profilePicture'
//   // })

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: updatedRole!,
//   }
//   res.status(200).json(IApiResponse)
// })

// // POST /api/roles/:roleId/set-modules
// export const setModules = catchAsync(async (req, res, next) => {
//   const { roleId } = req.params
//   const { moduleIds } = req.body
//   const assignedBy = req.session?.userId

//   if (!Array.isArray(moduleIds)) {
//     return next(appError('moduleIds must be an array', 400))
//   }

//   const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)
//   const UserModel = getUserModel(databaseConnection)

//   // Create modules array with assignedBy
//   const modules = moduleIds.map(moduleId => ({
//     module: moduleId,
//     assignedBy: assignedBy
//   }))

//   const role = await RoleModel.findByIdAndUpdate(
//     roleId,
//     { $set: { modules: modules } },
//     { new: true, runValidators: true }
//   )
	
// 	// .populate({
//   //   path: 'modules.module',
//   //   select: 'name title sl'
//   // }).populate({
//   //   path: 'modules.assignedBy',
//   //   select: 'name email profilePicture'
//   // })

//   if(!role) return next(appError('Role not found', 404))

//   const IApiResponse: IApiResponse<IRoleDocument> = {
//     status: 'success',
//     data: role,
//   }
//   res.status(200).json(IApiResponse)
// })



// // POST 	/api/roles/bulk
// export const bulkCreate = catchAsync(async (req, res, next) => {
// 	const databaseConnection = await getDatabaseConnection(req)
//   const RoleModel = getRoleModel(databaseConnection)

// 	const body = Array.isArray(req.body) ? req.body : [req.body]
// 	if(!body.length) return next(appError('payload body is empty', 404)	)

// 	const createdBy = req.session?.userId
// 	const now = new Date()
// 	const docsToInsert = body.map( body => ({ ...body, createdBy, createdAt: now })) 	

// 	// Step-1: validate before insert to reduce session transaction on validation error
// 	await Promise.all(docsToInsert.map( body => {
// 		const doc = new RoleModel(body)
// 		return doc.validate()
// 	}))


// 	// Step-2: handle hook login here, because hook not works on transaction

// 	// Step-3: perform insertMany inside a transaction
// 	const insertedDocs = await runInTransaction(databaseConnection, async (session) => {

// 		const docs: IRoleDocument[] = []

// 		for (let i = 0; i < docsToInsert.length; i += config.defaultBatchSize) {

// 			const batch = docsToInsert.slice(i, i + config.defaultBatchSize)

// 			// insertMany respects the session and will be part of the transaction
// 			// it will also run mongoose validation only if you pass instances or you validated earlier (we did)
// 			const inserted = await RoleModel.insertMany(batch, { session })
// 			// insertMany returns plain docs (not mongoose documents) depending on options; to be safe we push inserted

// 			docs.push(...(inserted as IRoleDocument[]))
// 		}
// 		return docs
// 	})

// 	const IApiResponse: IApiResponse<IRoleDocument[]> = {
// 		status: 'success',
// 		count: insertedDocs.length,
// 		data: insertedDocs,
// 	}
// 	res.status(201).json(IApiResponse)
// })


// // PATCH 	/api/roles/bulk
// export const bulkUpdate = catchAsync(async (req, res, next) => {
// 	const databaseConnection = await getDatabaseConnection(req)
// 	const RoleModel = getRoleModel(databaseConnection)

// 	const filteredBody = req.body
// 	if(!Array.isArray(filteredBody) || !filteredBody.length) return next(appError('body must be array object', 400))


// 	const ops = filteredBody.map( (u: any) => ({
// 		updateOne: {
// 			filter: { _id: u.id },
// 			update: { 
// 				$set: { 
// 					...u.data, 
// 					updatedBy: req.session?.userId, 
// 					updatedAt: new Date() 
// 				} 
// 			},
// 			upsert: false, 				// upsert: true 	=> update if exists, else insert
//       runValidators: true,  // enable mongoose validation
// 		}
// 	}));

// 	// // method-1: without session
// 	// const roles = await RoleModel.bulkWrite(ops, { ordered: true });

// 	// method-2: with session
// 	const modules = await runInTransaction(databaseConnection, async (session) => {
//     return await RoleModel.bulkWrite(ops, {
//       session,
//       ordered: true,        		// IMPORTANT: stop on first error
//     })
// 	})


// 	const IApiResponse: IApiResponse<any> = {
// 		status: 'success',
// 		count: modules.modifiedCount,
// 		data: modules,
// 	}
// 	res.status(201).json(IApiResponse)
// })



// // DELETE 	/api/roles/bulk
// export const bulkDelete = catchAsync(async (req, res, next) => {
// 	const ids = req.body
// 	if(!Array.isArray(ids) || !ids.length) return next(appError('body must be array Ids', 400))

// 	const databaseConnection = await getDatabaseConnection(req)
// 	const RoleModel = getRoleModel(databaseConnection)

// 	const ops = ids.map( (id: string) => ({
// 		updateOne: {
// 			filter: { _id: id },
// 			update: { 
// 				$set: { 
// 					isDeleted: true, 
// 					deletedBy: req.session?.userId, 
// 					deletedAt: new Date() 
// 				} 
// 			}
// 		}
// 	}))

// 	// Method-1: without session
// 	// const roles = await RoleModel.bulkWrite(ops) 														// soft delete

// 	// Method: with session
// 	const modules = await runInTransaction(databaseConnection, async (session) => { 			// soft delete 
// 		return await RoleModel.bulkWrite(ops, { session, ordered: false })
// 	})

// 	// await RoleModel.deleteMany({ _id: { $in: ids } }) 	// hard delete


// 	const IApiResponse: IApiResponse<any> = {
// 		status: 'success',
// 		count: modules.modifiedCount,
// 		data: modules,
// 	}
// 	res.status(200).json( IApiResponse )
// })
