// src/modules/user/user.controller.ts
import bcryptjs from 'bcryptjs'
import { isValidObjectId } from 'mongoose'
import type { IApiResponse } from '@/shared/types'
import { runInTransaction, getDatabaseConnection, apiFeatures, IQuery  } from '@/infrastructure/database'
import { catchAsync, appError } from '@/shared/errors'
import { config } from '@/config';
import { ModelCollection } from '@/constants'

import { getAuditModel, AuditAction } from '@/modules/audit'
import { 
  IUserBulkCreate, 
  IUserBulkDelete, 
  IUserBulkRestore, 
  IUserBulkUpdate, 
  IUserCreate, 
  IUserDelete, 
  IUserRestore, 
  IUserUpdate,
  IUserUpdateMe, 
} from './user.validator'
import * as userDto from './user.dto'
import { getUserModel } from './user.model'
import { IUserDocument } from './user.type'



// GET 	/api/users (admin only)
export const getAll = catchAsync<{}, IApiResponse<IUserDocument[]>, any, IQuery>(async (req, res, next) => {
  const databaseConnection = await getDatabaseConnection(req);
  const UserModel = getUserModel(databaseConnection)

  const filter = { isDeleted: { $ne: true } }
  const { query, total } = await apiFeatures(UserModel, req.query, filter)
  
  // Populate references
  query.populate('role', 'name title')
       .populate('shops', 'name title')
       .populate('branches', 'name title')
  
  const users = await query

  res.status(200).json({
    status: 'success',
    total,
    count: users.length,
    data: users,
  })
})

// POST 	/api/users (admin only - different from auth/register)
export const create = catchAsync<{}, IApiResponse<IUserDocument>, IUserCreate, IQuery>(async (req, res, next) => {
  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = userDto.filterCreateBody(req.body)

  // Check for duplicates
  const existingUser = await UserModel.findOne({
    $or: [
      { email: filteredBody.email },
      { username: filteredBody.username },
      { phone: filteredBody.phone },
      { customId: filteredBody.customId }
    ],
    isDeleted: { $ne: true }
  })

  if (existingUser) {
    return next(appError('User with this email, username, phone, or custom ID already exists', 400))
  }

  await runInTransaction(databaseConnection, async (session) => {
    const [user] = await UserModel.create([{
      ...filteredBody,
      createdBy,
      createdAt: new Date(),
      // Password will be hashed by pre-save hook
    }], { session })

    if (!user) throw appError('User creation failed', 500)
    
    const [audit] = await AuditModel.create([{
      performedBy: createdBy,
      belongsTo: user._id.toString(),
      entity: ModelCollection.User,
      action: AuditAction.CREATE,
      ipAddress: req.ip!,
      reason: filteredBody.reason,
      details: filteredBody.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Remove sensitive data
    user.password = undefined as any
    user.confirmPassword = undefined as any

    res.status(201).json({
      status: 'success',
      data: user,
    })
  })
})

// GET 	/api/users/:userId (admin only)
export const getById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, void, IQuery>(async (req, res, next) => {
  const { userId } = req.params
  if (!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)

  const user = await UserModel.findOne({ 
    _id: userId, 
    isDeleted: { $ne: true } 
  })
  .populate('role', 'name title')
  .populate('shops', 'name title')
  .populate('branches', 'name title')

  if (!user) return next(appError("No user found", 404))

  // Remove sensitive data
  user.password = undefined as any
  user.confirmPassword = undefined as any

  res.status(200).json({
    status: 'success',
    data: user,
  })
})

// GET 	/api/users/me (self)
export const getMe = catchAsync<{}, IApiResponse<IUserDocument>, void, IQuery>(async (req, res, next) => {
  const userId = req.session?.userId
  if (!userId) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)

  const user = await UserModel.findOne({ 
    _id: userId, 
    isDeleted: { $ne: true } 
  })
  .populate('role', 'name title')
  .populate('shops', 'name title')
  .populate('branches', 'name title')

  if (!user) return next(appError("No user found", 404))

  // Remove sensitive data
  user.password = undefined as any
  user.confirmPassword = undefined as any

  res.status(200).json({
    status: 'success',
    data: user,
  })
})

// PATCH 	/api/users/:userId (admin only)
export const updateById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, IUserUpdate, IQuery>(async (req, res, next) => {
  const { userId } = req.params
  if (!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

  const updatedBy = req.session?.userId
  if (!updatedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = userDto.filterUpdateBody(req.body)
  
  // If email is being updated, check for duplicates
  if (filteredBody.email) {
    const existingUser = await UserModel.findOne({
      email: filteredBody.email,
      _id: { $ne: userId },
      isDeleted: { $ne: true }
    })
    
    if (existingUser) {
      return next(appError('Email already in use by another user', 400))
    }
  }

  filteredBody.updatedBy = updatedBy
  filteredBody.isUpdated = true
  filteredBody.updatedAt = new Date()

  const filter = { _id: userId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const user = await UserModel.findOne(filter).session(session)
    if (!user) throw appError('No user found', 404)

    // If password is being updated, hash it
    if (filteredBody.password) {
      filteredBody.password = await bcryptjs.hash(filteredBody.password, 12)
      filteredBody.isAlreadyHashed = true
    }

    user.set(filteredBody)
    await user.validate()
    await user.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: user._id.toString(),
      entity: ModelCollection.User,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Remove sensitive data
    user.password = undefined as any
    user.confirmPassword = undefined as any

    res.status(200).json({
      status: 'success',
      data: user,
    })
  })
})

// PATCH 	/api/users/me (self update)
export const updateMe = catchAsync<{}, IApiResponse<IUserDocument>, IUserUpdateMe, IQuery>(async (req, res, next) => {
  const userId = req.session?.userId
  if (!userId) return next(appError('Not authenticated', 401))

  const updatedBy = userId
  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = userDto.filterUpdateMeBody(req.body)
  
  // Don't allow role changes via self-update
  delete (filteredBody as any).role
  delete (filteredBody as any).roleName
  delete (filteredBody as any).isVerified

  // If email is being updated, check for duplicates
  if (filteredBody.email) {
    const existingUser = await UserModel.findOne({
      email: filteredBody.email,
      _id: { $ne: userId },
      isDeleted: { $ne: true }
    })
    
    if (existingUser) {
      return next(appError('Email already in use by another user', 400))
    }
  }

  filteredBody.updatedBy = updatedBy
  filteredBody.isUpdated = true
  filteredBody.updatedAt = new Date()

  const filter = { _id: userId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const user = await UserModel.findOne(filter).session(session)
    if (!user) throw appError('No user found', 404)

    user.set(filteredBody)
    await user.validate()
    await user.save({ session })

    const [audit] = await AuditModel.create([{
      performedBy: updatedBy,
      belongsTo: user._id.toString(),
      entity: ModelCollection.User,
      action: AuditAction.UPDATE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Remove sensitive data
    user.password = undefined as any
    user.confirmPassword = undefined as any

    res.status(200).json({
      status: 'success',
      data: user,
    })
  })
})

// DELETE 	/api/users/:userId (admin only)
export const deleteById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, IUserDelete, IQuery>(async (req, res, next) => {
  const { userId } = req.params
  if (!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

  const deletedBy = req.session?.userId
  if (!deletedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = userDto.filterDeleteBody(req.body)

  const filter = { _id: userId, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const user = await UserModel.findOne(filter).session(session)
    if (!user) throw appError('No user found', 404)

    // Don't allow deleting own account via this route
    if (user._id.toString() === deletedBy) {
      throw appError('Cannot delete your own account via this route. Use delete-me instead.', 400)
    }

    await user.softDelete(deletedBy, { session })

    const [audit] = await AuditModel.create([{
      performedBy: deletedBy,
      belongsTo: user._id.toString(),
      entity: ModelCollection.User,
      action: AuditAction.DELETE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    res.status(200).json({
      status: 'success',
      message: 'User deleted successfully',
    })
  })
})

// DELETE 	/api/users/me (self delete)
export const deleteMe = catchAsync<{}, IApiResponse<IUserDocument>, IUserDelete, IQuery>(async (req, res, next) => {
  const deletedBy = req.session?.userId
  if (!deletedBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = userDto.filterDeleteBody(req.body)

  const filter = { _id: deletedBy, isDeleted: { $ne: true } }

  await runInTransaction(databaseConnection, async (session) => {
    const user = await UserModel.findOne(filter).session(session)
    if (!user) throw appError('No user found', 404)

    await user.softDelete(deletedBy, { session })

    const [audit] = await AuditModel.create([{
      performedBy: deletedBy,
      belongsTo: user._id.toString(),
      entity: ModelCollection.User,
      action: AuditAction.DELETE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)

    // Logout after self-deletion
    // await tokenService.removeTokenFromCookie(req)

    res.status(200).json({
      status: 'success',
      message: 'Your account has been deleted successfully',
    })
  })
})

// PATCH 	/api/users/:userId/restore (admin only)
export const restoreById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, IUserRestore, IQuery>(async (req, res, next) => {
  const { userId } = req.params
  if (!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

  const restoredBy = req.session?.userId
  if (!restoredBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const filteredBody = userDto.filterRestoreBody(req.body)

  await runInTransaction(databaseConnection, async (session) => {
    const filter = { _id: userId, isDeleted: true }
    
    const user = await UserModel.findOne(filter).session(session)
    if (!user) throw appError('No deleted user found', 404)

    await user.softRestore(restoredBy, { session })
    
    const [audit] = await AuditModel.create([{
      performedBy: restoredBy,
      belongsTo: user._id.toString(),
      entity: ModelCollection.User,
      action: AuditAction.RESTORE,
      ipAddress: req.ip!,
      reason: filteredBody?.reason,
      details: filteredBody?.details,
    }], { session })

    if (!audit) throw appError('Audit creation failed', 500)
    
    // Remove sensitive data
    user.password = undefined as any
    user.confirmPassword = undefined as any

    res.status(200).json({
      status: 'success',
      message: 'User restored successfully',
      data: user,
    })
  })
})

// Bulk Operations (admin only)

// POST 	/api/users/bulk
export const bulkCreate = catchAsync<{}, IApiResponse<IUserDocument[]>, IUserBulkCreate, IQuery>(async (req, res, next) => {
  const body = Array.isArray(req.body) ? req.body : [req.body]
  if (!body.length) return next(appError('Payload body is empty', 400))

  const createdBy = req.session?.userId
  if (!createdBy) return next(appError('Not authenticated', 401))

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const now = new Date()
  const docsToInsert = body.map(item => ({ 
    ...userDto.filterCreateBody(item), 
    createdBy, 
    createdAt: now 
  }))

  // Check for duplicates before insert
  const emails = docsToInsert.map(doc => doc.email)
  const usernames = docsToInsert.map(doc => doc.username)
  const phones = docsToInsert.map(doc => doc.phone)
  const customIds = docsToInsert.map(doc => doc.customId)

  const existingUsers = await UserModel.find({
    $or: [
      { email: { $in: emails } },
      { username: { $in: usernames } },
      { phone: { $in: phones } },
      { customId: { $in: customIds } }
    ],
    isDeleted: { $ne: true }
  })

  if (existingUsers.length > 0) {
    const existingFields = existingUsers.map(user => 
      `${user.email}/${user.username}/${user.phone}/${user.customId}`
    ).join(', ')
    return next(appError(`Some users already exist: ${existingFields}`, 400))
  }

  // Validate before insert
  await Promise.all(docsToInsert.map(item => {
    const doc = new UserModel(item)
    return doc.validate()
  }))

  const insertedDocs = await runInTransaction(databaseConnection, async (session) => {
    const docs: IUserDocument[] = []

    for (let i = 0; i < docsToInsert.length; i += config.defaultBatchSize) {
      const batch = docsToInsert.slice(i, i + config.defaultBatchSize)
      const inserted = await UserModel.insertMany(batch, { session })
      docs.push(...(inserted as IUserDocument[]))
    }

    // Create audit logs
    const auditDocs = docs.map(doc => ({
      performedBy: createdBy,
      belongsTo: doc._id.toString(),
      entity: ModelCollection.User,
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

  // Remove sensitive data
  insertedDocs.forEach(doc => {
    doc.password = undefined as any
    doc.confirmPassword = undefined as any
  })

  res.status(201).json({
    status: 'success',
    count: insertedDocs.length,
    data: insertedDocs,
  })
})

// PATCH 	/api/users/bulk
export const bulkUpdate = catchAsync<{}, IApiResponse<IUserDocument[]>, IUserBulkUpdate, IQuery>(async (req, res, next) => {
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
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const result = await runInTransaction(databaseConnection, async (session) => {
    // Load existing docs
    const existingDocs = await UserModel.find({ 
      _id: { $in: filteredBody.map(i => i.id) }, 
      isDeleted: { $ne: true } 
    }).session(session)

    const docMap = new Map(existingDocs.map(doc => [doc._id.toString(), doc]))

    // Apply updates and validate
    await Promise.all(filteredBody.map(async ({ id, data }) => {
      const doc = docMap.get(id)
      if (!doc) throw appError(`User ${id} not found`, 404)

      const updateData = userDto.filterUpdateBody(data)
      
      // If password is being updated, hash it
      if (updateData.password) {
        updateData.password = await bcryptjs.hash(updateData.password, 12)
        updateData.isAlreadyHashed = true
      }

      doc.set({
        ...updateData,
        updatedBy,
        isUpdated: true,
        updatedAt: new Date(),
      })

      await doc.validate()
    }))

    // Prepare bulk write operations
    const userOps = existingDocs.map(doc => ({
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
          entity: ModelCollection.User,
          action: AuditAction.UPDATE,
          ipAddress: req.ip!,
          reason: data?.reason,
          details: data?.details,
          createdAt: new Date(),
        }
      }
    }))

    const userResult = await UserModel.bulkWrite(userOps, { session, ordered: true })
    if (!userResult.modifiedCount) throw appError('No documents updated', 404)

    const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: true })
    if (!auditResult.insertedCount) throw appError('No audit created', 404)

    return userResult
  })

  res.status(200).json({
    status: 'success',
    message: `${result.modifiedCount} user(s) updated successfully`,
    count: result.modifiedCount,
  })
})

// DELETE 	/api/users/bulk
export const bulkDelete = catchAsync<{}, IApiResponse<IUserDocument>, IUserBulkDelete, IQuery>(async (req, res, next) => {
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

  // Don't allow self-deletion via bulk delete
  if (filteredBody.some(item => item.id === deletedBy)) {
    return next(appError('Cannot delete your own account via bulk delete', 400))
  }

  const databaseConnection = await getDatabaseConnection(req)
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const deleteOps = filteredBody.map(item => ({
    updateOne: {
      filter: { 
        _id: item.id, 
        isDeleted: false,
        // _id: { $ne: deletedBy } // Extra safety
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
        entity: ModelCollection.User,
        action: AuditAction.DELETE,
        ipAddress: req.ip!,
        reason: data?.reason,
        details: data?.details,
        createdAt: new Date(),
      }
    }
  }))

  const result = await runInTransaction(databaseConnection, async (session) => {
    const deleteResult = await UserModel.bulkWrite(deleteOps, { session, ordered: false })
    if (!deleteResult.modifiedCount) throw appError('No documents deleted', 404)

    if (deleteResult.modifiedCount) {
      const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: false })
      if (!auditResult.insertedCount) throw appError('No audit created', 404)
    }

    return deleteResult
  })

  res.status(200).json({
    status: 'success',
    message: `${result.modifiedCount} user(s) deleted successfully`,
    count: result.modifiedCount,
  })
})

// PATCH 	/api/users/bulk/restore
export const bulkRestore = catchAsync<{}, IApiResponse<IUserDocument>, IUserBulkRestore, IQuery>(async (req, res, next) => {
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
  const UserModel = getUserModel(databaseConnection)
  const AuditModel = getAuditModel(databaseConnection)

  const restoredCount = await runInTransaction(databaseConnection, async (session) => {
    const ids = payload.map(item => item.id)

    const result = await UserModel.updateMany(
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

    if (result.modifiedCount === 0) throw appError('No deleted users found', 404)

    const auditDocs = payload.map(item => ({
      performedBy: restoredBy,
      belongsTo: item.id,
      entity: ModelCollection.User,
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
    message: `${restoredCount} user(s) restored successfully`,
    count: restoredCount,
  })
})



// // src/modules/user/user.controller.ts
// import type { IApiResponse } from '@/shared/types/common.type'
// import type { IUserDocument } from '@/modules/user/user.type'

// import { promisify } from "node:util";
// import { getDatabaseConnection } from '@/infrastructure/database/database'
// import { getUserModel } from "@/modules/user/user.model";
// import { appError, catchAsync } from '@/shared/errors'
// import { apiFeatures, IQuery } from "@/shared/utils/apiFeatures";
// import * as fileService from "@/infrastructure/storage/file.service";
// import { getCustomId } from '@/shared/utils'
// import { RoleName } from '@/constants/user.constant'
// import { getRoleModel } from '@/modules/role/role.model'
// import { getModuleModel } from '@/modules/module/module.model'
// import { getModuleGroupModel } from '@/modules/moduleGroup/moduleGroup.model'

// import { isValidObjectId, Types } from 'mongoose'
// import { runInTransaction } from '@/infrastructure/database/mongodb.utils'
// import { ModelCollection } from '@/constants'
// import { config } from '@/config'
// import { AuditAction } from '../audit/audit.type'
// import * as userDto from './user.dto'
// import { getAuditModel } from '../audit/audit.model'
// import { IUserBulkCreate, IUserBulkDelete, IUserBulkRestore, IUserBulkUpdate, IUserCreate, IUserDelete, IUserRestore, IUserUpdate } from './user.validator'


// // GET 	/api/users
// export const getAll = catchAsync<{}, IApiResponse<IUserDocument[]>, void, IQuery>(async (req, res, next) => {
// 	const databaseConnection = await getDatabaseConnection(req);
// 	const UserModel = getUserModel(databaseConnection)
// 	// const users = await UserModel.find()

// 	// must exists before populate, even in hook
//   getRoleModel(databaseConnection)
//   getModuleGroupModel(databaseConnection)
//   getModuleModel(databaseConnection)

// 	const filter = {}
//   const { query, total } = await apiFeatures<IUserDocument>(UserModel, req.query, filter)

// 	query.populate('role')
// 	// query.populate('role', 'name modules.module')
//   const users = await query

// 	const IApiResponse: IApiResponse<IUserDocument[]> = {
// 		status: 'success',
// 		count: users.length,
// 		total,
// 		data: users,
// 	}
// 	res.status(200).json( IApiResponse )
// });


// // POST 	/api/users/
// export const createUser = catchAsync<{}, IApiResponse<IUserDocument>, IUserCreate, IQuery>(async (req, res, next) => {
// 	try {
// 		const createdBy = req.session?.userId
// 		if(!createdBy) return next(appError('you are not logged in user', 404))

// 		const databaseConnection = await getDatabaseConnection(req);
// 		const UserModel = getUserModel(databaseConnection)

// 		const filteredBody = userDto.filterCreateBody(req.body)
// 		filteredBody.profilePicture = undefined

// 		// if (filteredBody.profilePicture) {
// 		// 	const { error, image: profilePicture } = await fileService.uploadFile(filteredBody.profilePicture, '/users')
// 		// 	if (error) return next(appError( `profilePicture image upload error: ${error}`))

// 		// 	// update with new image, if update fialed then delete this image from catch block
// 		// 	filteredBody.profilePicture = profilePicture
// 		// }

// 		if(filteredBody.location) {
// 			if (filteredBody.location.coordinates?.length !== 2) return next(appError( `coordinates must required`))

// 			const [lat, lng] = filteredBody.location.coordinates;   // already in [lng, lat] format
// 			filteredBody.location = {
// 				type: "Point",
// 				coordinates: [lng, lat],
// 				radious: filteredBody.location.radious
// 			};
// 		}

// 		filteredBody.isAlreadyHashed = false;
// 		filteredBody.createdBy = createdBy
// 		filteredBody.createdAt = new Date()
// 		filteredBody.expiresAt = new Date()
// 		filteredBody.customId = await getCustomId({ 			// <= SHP001, SHP002...
// 			Model: UserModel,
// 			prefix: "SHP",
// 			numberLength: 3
// 		});

// 		filteredBody.roleName = req.subdomain ? RoleName.ADMIN : RoleName.SHOP_OWNER 
// 		filteredBody.role = 'admin'

// 		// Add audit logging
// 		const AuditModel = getAuditModel(databaseConnection)

// 		await runInTransaction(databaseConnection, async (session) => {
// 			const [user] = await UserModel.create([filteredBody], { session })
// 			if(!user) throw appError('no user found', 404)

// 			const [audit] = await AuditModel.create({
// 				performedBy: createdBy,
// 				belongsTo: user._id.toString(),
// 				entity: ModelCollection.User,
// 				action: AuditAction.CREATE,
// 				ipAddress: req.ip!,
// 				reason: filteredBody.reason,
// 				details: filteredBody.details,
// 			}, { session })
// 			if(!audit) throw appError('no audit found', 404)

// 			const IApiResponse: IApiResponse<IUserDocument> = {
// 				status: 'success',
// 				data: user,
// 			}
// 			res.status(200).json( IApiResponse )
// 		})

// 	} catch (err: unknown) {
// 		// setTimeout(() => {
// 		// 	if (req.body.profilePicture?.secure_url) promisify(fileService.removeFile)(req.body.profilePicture.secure_url)
// 		// }, 1000)

// 		if (err instanceof Error) next(appError(err.message))
// 		if (typeof err === 'string') next(appError(err))
// 	}
// });




// // GET 	/api/users/:userId
// export const getById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, void, IQuery>(async (req, res, next) => {
//   const { userId } = req.params

// 	if(!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

// 	// const roleName = req.session?.user?.roleName
//   // if(!roleName) return next(appError("customer don't have access to this route", 404 ))

//   const databaseConnection = await getDatabaseConnection(req)
// 	const UserModel = getUserModel(databaseConnection)

// 	// must exists before populate, even in hook
//   getRoleModel(databaseConnection)
//   getModuleGroupModel(databaseConnection)
//   getModuleModel(databaseConnection)


//   // const CustomerModel = getSubdomainCustomerModel(databaseConnection);
//   // const HRMDepertmentModel = getHRMDepartmentModel(databaseConnection);
//   // const SubdomainBranchModel = getSubdomainBranchModel(databaseConnection);
//   // const FoodPosModel = getSubdomainFoodPosModel(databaseConnection);
//   // getShopModel(databaseConnection);
//   // getSubdomainRecipeModel(databaseConnection);

// 	// const filter: any = { _id: userId, }
// 	// if(roleName === 'shop_owner') filter.roleName = 'shop_owner' 

//   const user = await UserModel.findById(userId)
//   // const user = await UserModel.findOne(filter).populate("shops") 
// 	// const user = await UserModel.findById(userId).populate('shops') || await CustomerModel.findById(userId);
//   if(!user) return next(appError("no user found", 404, ))

// 	await user.populate('role')
// 	// await UserModel.populate(user, 'role')

//   // await UserModel.populate(user, {
//   //   path: "reportingBoss",
//   //   model: UserModel,
//   //   select: "name email profilePicture",
//   // });

//   // await HRMDepertmentModel.populate(user, {
//   //   path: "departments.departmentId",
//   //   model: HRMDepertmentModel,
//   //   select: "departmentName",
//   // });

//   // await SubdomainBranchModel.populate(user, {
//   //   path: "branch",
//   //   model: SubdomainBranchModel,
//   //   select: "branchName",
//   // });

//   // // ✅ ADD THIS: Populate delivery.orders with rider info
//   // await FoodPosModel.populate(user, {
//   //   path: "delivery.orders",
//   //   model: FoodPosModel,
//   //   populate: {
//   //     path: "rider",
//   //     model: UserModel,
//   //     select: "name phone profilePicture profileImage designation userIdNumber",
//   //   },
//   // });

// 	const IApiResponse: IApiResponse<IUserDocument> = {
// 		status: 'success',
// 		data: user,
// 	}
// 	res.status(200).json( IApiResponse )
// })




// // PATCH 	/api/users/:userId
// export const updateById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, IUserUpdate, IQuery>(async (req, res, next) => {
// 	try {
// 		const { userId } = req.params;
// 		if(!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

// 		const updatedBy = req.session?.userId
// 		if(!updatedBy) return next(appError('you are not logged in user', 404))

// 		const databaseConnection = await getDatabaseConnection(req)
// 		const UserModel = getUserModel(databaseConnection)
// 		const AuditModel = getAuditModel(databaseConnection)

// 		const filteredBody = userDto.filterUpdateBody(req.body)
// 		filteredBody.updatedBy = updatedBy
// 		filteredBody.isUpdated = true
// 		filteredBody.updatedAt = new Date()

// 		// if (filteredBody.profilePicture?.startsWith('data')) {
// 		// 	const { error, image: profilePicture } = await fileService.uploadFile(filteredBody.profilePicture, '/users')
// 		// 	if (error) return next(appError( `profilePicture image upload error: ${error}`))

// 		// 	// update with new image, if update fialed then delete this image from catch block
// 		// 	filteredBody.profilePicture = profilePicture
// 		// }

// 		// if (filteredBody.location) {
// 		// 	if (filteredBody.location.coordinates?.length !== 2) return next(appError( `coordinates must required`))

// 		// 	const [lat, lng] = filteredBody.location.coordinates;   // already in [lng, lat] format
// 		// 	filteredBody.location = {
// 		// 		type: "Point",
// 		// 		coordinates: [lng, lat],
// 		// 		radious: filteredBody.location.radious
// 		// 	};
// 		// }

// 		const filter = { _id: userId, isDeleted: { $ne: true } }

// 		await runInTransaction(databaseConnection, async (session) => {
// 			const user = await UserModel.findOne(filter).session(session)
// 			if (!user) throw appError( 'no user found')

// 			user.set(filteredBody)
// 			await user.validate()
// 			await user.save({ session })

// 			const [audit] = await AuditModel.create({
// 				performedBy: updatedBy,
// 				belongsTo: user._id.toString(),
// 				entity: ModelCollection.User,
// 				action: AuditAction.UPDATE,
// 				ipAddress: req.ip!,
// 				reason: filteredBody?.reason,
// 				details: filteredBody.details
// 			}, { session })
// 			if(!audit) throw appError('audit creation failed', 500)

// 			const IApiResponse: IApiResponse<IUserDocument> = {
// 				status: 'success',
// 				data: user,
// 			}
// 			res.status(200).json( IApiResponse )
// 		})

// 	} catch (err: unknown) {
// 		// setTimeout(() => {
// 		// 	if (req.body.profilePicture?.secure_url) promisify(fileService.removeFile)(req.body.profilePicture.secure_url)
// 		// }, 1000)

// 		if (err instanceof Error) next(appError(err.message))
// 		if (typeof err === 'string') next(appError(err))
// 	}
// });

// // DELETE 	/api/users/:userId
// export const deleteById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, IUserDelete, IQuery>(async (req, res, next) => {
// 	const { userId } = req.params;
// 	if(!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

// 	const reason = req.body?.reason
// 	const details = req.body?.details

// 	const deletedBy = req.session?.userId
// 	if(!deletedBy) return next(appError('you are not logged in user', 404))

// 	const databaseConnection = await getDatabaseConnection(req)
// 	const UserModel = getUserModel(databaseConnection)
// 	const AuditModel = getAuditModel(databaseConnection)

// 	// For hard delete (permanent delete)
// 	// const user = await UserModel.findByIdAndDelete(userId)
// 	// if (!user) return next(appError( 'no user found'))

// 	// For soft delete
// 	await runInTransaction(databaseConnection, async (session) => {
// 		const filter = { _id: userId, isDeleted: { $ne: true } }

// 		const user = await UserModel.findOne(filter).session(session)
// 		if (!user) throw appError( 'no user found')

// 		await user.softDelete(deletedBy, { session })

// 		const [audit] = await AuditModel.create({
// 			performedBy: deletedBy,
// 			belongsTo: user._id.toString(),
// 			entity: ModelCollection.User,
// 			action: AuditAction.DELETE,
// 			ipAddress: req.ip!,
// 			reason,
// 			details,
// 		}, { session })
// 		if(!audit) throw appError('audit creation failed', 500)

// 		res.status(200).json({
// 			status: 'success',
// 			message: 'user deleted successfully',
// 		})
// 	})

// 	// const IApiResponse: IApiResponse<IUserDocument> = {
// 	// 	status: 'success',
// 	// 	data: user,
// 	// }
// 	// res.status(204).json( IApiResponse )
// });





// // PATCH 	/api/users/:userId/restore
// export const restoreById = catchAsync<{ userId: string }, IApiResponse<IUserDocument>, IUserRestore, IQuery>(async (req, res, next) => {
// 	const { userId } = req.params
// 	if(!isValidObjectId(userId)) return next(appError('Not valid ObjectId'))

// 	const restoredBy = req.session?.userId
// 	if(!restoredBy) return next(appError('you are not logged in user', 404))

// 	const databaseConnection = await getDatabaseConnection(req)
// 	const UserModel = getUserModel(databaseConnection)
// 	const AuditModel = getAuditModel(databaseConnection)

// 	const { reason, details } = req.body

// 	await runInTransaction(databaseConnection, async (session) => {
// 		const filter = { _id: userId, isDeleted: true }
		
// 		const body = {
// 			isDeleted: false,
// 			deletedAt: undefined,
// 			deletedBy: undefined,
// 			isRestored: true,
// 			restoredAt: new Date(),
// 			restoredBy: new Types.ObjectId(restoredBy)
// 		}

// 		const deletedDoc = await UserModel.findOneAndUpdate(filter, body, { new: true, runValidators: true }).setOptions({ includeDeleted: true }).session(session);
// 		if(!deletedDoc) throw appError('No deleted document found', 404)
		
// 		const [audit] = await AuditModel.create({
// 			performedBy: restoredBy,
// 			belongsTo: deletedDoc._id.toString(),
// 			entity: ModelCollection.User,
// 			action: AuditAction.RESTORE,
// 			ipAddress: req.ip!,
// 			reason,
// 			details,
// 		}, { session })
// 		if(!audit) throw appError('audit creation failed', 500)
		
// 		res.status(200).json({
// 			status: 'success',
// 			message: 'document restored successfully',
// 			data: deletedDoc
// 		})
// 	})
// })

// // POST 	/api/users/bulk
// export const bulkCreate = catchAsync<{}, IApiResponse<IUserDocument[]>, IUserBulkCreate, IQuery>(async (req, res, next) => {
// 	const body = Array.isArray(req.body) ? req.body : [req.body]
// 	if(!body.length) return next(appError('payload body is empty', 404))

// 	const createdBy = req.session?.userId
// 	if(!createdBy) return next(appError('you are not logged in user', 404))

// 	const databaseConnection = await getDatabaseConnection(req)
// 	const UserModel = getUserModel(databaseConnection)
// 	const AuditModel = getAuditModel(databaseConnection)

// 	const	customId = await getCustomId({
// 			Model: UserModel,
// 			prefix: "SHP",
// 			numberLength: 3
// 		})

// 	const now = new Date()
// 	const docsToInsert = body.map( body => ({ 
// 		...body, 
// 		createdBy, 
// 		createdAt: now,
// 		expiresAt: new Date(),
// 		isAlreadyHashed: false,
// 		customId
// 	})) 	

// 	// Validate before insert
// 	await Promise.all(docsToInsert.map( body => {
// 		const doc = new UserModel(body)
// 		return doc.validate()
// 	}))

// 	const insertedDocs = await runInTransaction(databaseConnection, async (session) => {
// 		const docs: IUserDocument[] = []

// 		for (let i = 0; i < docsToInsert.length; i += config.defaultBatchSize) {
// 			const batch = docsToInsert.slice(i, i + config.defaultBatchSize)
// 			const inserted = await UserModel.insertMany(batch, { session })
// 			docs.push(...(inserted as IUserDocument[]))
// 		}

// 		// Create audit logs
// 		const auditDocs = docs.map(doc => ({
// 			performedBy: createdBy,
// 			belongsTo: doc._id.toString(),
// 			entity: ModelCollection.User,
// 			action: AuditAction.CREATE,
// 			ipAddress: req.ip!,
// 			reason: null,
// 			details: null,
// 			createdAt: now,
// 		}))

// 		const auditResult = await AuditModel.insertMany(auditDocs, { session })
// 		if(!auditResult.length) throw appError('Audit creation failed', 500)

// 		return docs
// 	})

// 	res.status(201).json({
// 		status: 'success',
// 		count: insertedDocs.length,
// 		data: insertedDocs,
// 	})
// })

// // PATCH 	/api/users/bulk
// export const bulkUpdate = catchAsync<{}, IApiResponse<IUserDocument[]>, IUserBulkUpdate, IQuery>(async (req, res, next) => {
// 	const updatedBy = req.session?.userId
// 	if(!updatedBy) return next(appError('you are not logged in user', 404))

// 	const filteredBody = req.body
// 	if(!Array.isArray(filteredBody) || !filteredBody.length) return next(appError('body must be array object', 400))

// 	if(!filteredBody.every( item => isValidObjectId( item.id))) return next(appError('Invalid id in payload', 400))

// 	const databaseConnection = await getDatabaseConnection(req)
// 	const UserModel = getUserModel(databaseConnection)
// 	const AuditModel = getAuditModel(databaseConnection)

// 	const result = await runInTransaction(databaseConnection, async (session) => {
// 		const existingDocs = await UserModel.find({ _id: { $in: filteredBody.map(i => i.id) }, isDeleted: { $ne: true } }).session(session)

// 		const docMap = new Map( existingDocs.map(doc => [doc._id.toString(), doc]))

// 		await Promise.all( filteredBody.map(async ({ id, data }) => {
// 			const doc = docMap.get(id)
// 			if (!doc) throw appError(`User ${id} not found`, 404)

// 			// Filter and update user-specific fields
// 			const filteredData = userDto.filterUpdateBody(data)
// 			doc.set({
// 				...filteredData,
// 				updatedBy,
// 				isUpdated: true,
// 				updatedAt: new Date(),
// 			})

// 			await doc.validate()
// 		}))

// 		const userOps = existingDocs.map( (doc) => ({
// 			updateOne: {
// 				filter: { _id: doc._id, },
// 				update: { $set: doc.toObject() },
// 			}
// 		}))

// 		const auditOps = filteredBody.map(({ id, data: { reason, details } }) => ({
// 			insertOne: {
// 				document: {
// 					performedBy: updatedBy,
// 					belongsTo: id,
// 					entity: ModelCollection.User,
// 					action: AuditAction.UPDATE,
// 					ipAddress: req.ip!,
// 					reason,
// 					details,
// 					createdAt: new Date(),
// 				}
// 			}
// 		}))

// 		const userResult = await UserModel.bulkWrite(userOps, { session, ordered: true })
// 		if(!userResult.modifiedCount) throw appError('No documents updated', 404)

// 		const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: true })
// 		if(!auditResult.insertedCount) throw appError('No audit created', 404)

// 		return userResult
// 	})

// 	const isFound = result.modifiedCount
// 	const statusCode = isFound ? 200 : 404

// 	res.status(statusCode).json({
// 		status: isFound ? 'success' : 'failed',
// 		message: isFound ? 'Users updated successfully' : 'Users not found',
// 		count: isFound,
// 	})
// })

// // DELETE 	/api/users/bulk
// export const bulkDelete = catchAsync<{}, IApiResponse<IUserDocument>, IUserBulkDelete, IQuery>(async (req, res, next) => {
// 	const deletedBy = req.session?.userId
// 	if(!deletedBy) return next(appError('you are not logged in user', 404))

// 	const filteredBody = req.body
// 	if(!Array.isArray(filteredBody) || !filteredBody.length) return next(appError('body must be array object', 400))

// 	if(!filteredBody.every( item => isValidObjectId( item.id))) return next(appError('Invalid id in payload', 400))

// 	const databaseConnection = await getDatabaseConnection(req)
// 	const UserModel = getUserModel(databaseConnection)
// 	const AuditModel = getAuditModel(databaseConnection)

// 	const ops = filteredBody.map( (u) => ({
// 		updateOne: {
// 			filter: { 
// 				_id: u.id,
// 				isDeleted: { $ne: true },
// 			},
// 			update: { 
// 				$set: { 
// 					isDeleted: true, 
// 					deletedBy,
// 					deletedAt: new Date() 
// 				} 
// 			}
// 		}
// 	}))

// 	const auditOps = filteredBody.map(({ id, data: { reason, details }}) => ({
// 		insertOne: {
// 			document: {
// 				performedBy: deletedBy,
// 				belongsTo: id,
// 				entity: ModelCollection.User,
// 				action: AuditAction.DELETE,
// 				ipAddress: req.ip!,
// 				reason,
// 				details,
// 				createdAt: new Date(),
// 			}
// 		}
// 	}))

// 	const result = await runInTransaction(databaseConnection, async (session) => {
// 		const deleteResult = await UserModel.bulkWrite(ops, { session, ordered: false })
// 		if(!deleteResult.modifiedCount) throw appError('No documents deleted', 404)

// 		if(deleteResult.modifiedCount) {
// 			const auditResult = await AuditModel.bulkWrite(auditOps, { session, ordered: false })
// 			if(!auditResult.insertedCount) throw appError('No audit created', 404)
// 		}

// 		return deleteResult
// 	})

// 	const isFound = result.modifiedCount
// 	const statusCode = isFound ? 200 : 404

// 	res.status(statusCode).json({
// 		status: isFound ? 'success' : 'failed',
// 		message: isFound ? 'Users deleted successfully' : 'Users not found',
// 		count: isFound,
// 	})
// })

// // PATCH 	/api/users/bulk/restore
// export const bulkRestore = catchAsync<{}, IApiResponse<IUserDocument>, IUserBulkRestore, IQuery >(async (req, res, next) => {
// 	const restoredBy = req.session?.userId
// 	if(!restoredBy) return next(appError('Unauthorized', 401))

// 	const payload = req.body
// 	if(!Array.isArray(payload) || payload.length === 0) return next(appError('Body must be a non-empty array', 400))

// 	if(!payload.every(item => isValidObjectId(item.id))) return next(appError('Invalid id in payload', 400))

// 	const databaseConnection = await getDatabaseConnection(req)
// 	const UserModel = getUserModel(databaseConnection)
// 	const AuditModel = getAuditModel(databaseConnection)

// 	const restoredCount = await runInTransaction(databaseConnection, async (session) => {
// 		const ids = payload.map(i => i.id)

// 		const result = await UserModel.updateMany(
// 			{ _id: { $in: ids }, isDeleted: true },
// 			{
// 				$set: {
// 					isDeleted: false,
// 					isRestored: true,
// 					restoredAt: new Date(),
// 					restoredBy,
// 				},
// 				$unset: {
// 					deletedAt: "",
// 					deletedBy: "",
// 				}
// 			},
// 			{ session }
// 		)

// 		if(result.modifiedCount === 0) throw appError('No deleted documents found', 404)

// 		// Audit (bulk)
// 		const auditDocs = payload.map(item => ({
// 			performedBy: restoredBy,
// 			belongsTo: item.id,
// 			entity: ModelCollection.User,
// 			action: AuditAction.RESTORE,
// 			ipAddress: req.ip!,
// 			reason: item.data?.reason,
// 			details: item.data?.details,
// 			createdAt: new Date(),
// 		}))

// 		const auditResult = await AuditModel.insertMany(auditDocs, { session })
// 		if(!auditResult.length) throw appError('Audit creation failed', 500)

// 		return result.modifiedCount
// 	})

// 	const statusCode = restoredCount > 0 ? 200 : 404
// 	res.status(statusCode).json({
// 		status: restoredCount > 0 ? 'success' : 'failed',
// 		message: restoredCount > 0 ? `${restoredCount} user(s) restored successfully` : 'No deleted users found',
// 		count: restoredCount
// 	})
// })










