// src/modules/user/user.route.ts
import express from "express";
import { zodValidate } from '@/shared/middlewares'
import { addUserId, protect } from '@/modules/auth'

import { userBulkRestore, userCreate, userUpdate, userBulkCreate, userBulkUpdate, userBulkDelete } from './user.validator'
import * as userController from "./user.controller"

const protectMe = [protect, addUserId]

// /api/users/
export const router = express.Router();

// Self operations - protected
router
  .route('/me') 
  .get(protectMe, userController.getMe)
  .patch(protectMe, zodValidate(userUpdate), userController.updateMe)
  .delete(protectMe, userController.deleteMe)

// Admin CRUD operations
router.route('/')
  .get(protect,  userController.getAll)
  .post(protect, zodValidate(userCreate), userController.create)

router.route('/bulk')
  .post(protect, zodValidate(userBulkCreate), userController.bulkCreate)
  .patch(protect, zodValidate(userBulkUpdate), userController.bulkUpdate)
  .delete(protect, zodValidate(userBulkDelete), userController.bulkDelete)

router.patch('/bulk/restore', protect, zodValidate(userBulkRestore), userController.bulkRestore)
router.patch('/:userId/restore', protect, userController.restoreById)

router.route('/:userId')
  .get(protect, userController.getById)
  .patch(protect, zodValidate(userUpdate), userController.updateById)
  .delete(protect, userController.deleteById)


// // src/modules/user/user.route.ts
// import express from "express";
// import * as authMiddleware from "@/shared/middlewares/auth.middleware";
// import * as userController from "@/modules/user/user.controller";
// import { zodValidate } from '@/shared/middlewares/zodValidator'
// import { userBulkRestore, userCreate, userUpdate } from '@/modules/user/user.validator'

// const protectMe = [authMiddleware.protect, authMiddleware.addUserId]

// // /api/users/
// export const router = express.Router();

// router
// 	.route('/me') 
// 	.get(protectMe, userController.getById)
// 	.patch(protectMe, userController.updateById)
// 	.delete(protectMe, userController.deleteById)

// router
// 	.route("/")
// 	.get(userController.getAll)
// 	.post(zodValidate(userCreate), userController.createUser)

// router.route('/bulk')
// 	.post(authMiddleware.protect, userController.bulkCreate)
// 	.patch(authMiddleware.protect, userController.bulkUpdate)
// 	.delete(authMiddleware.protect, userController.bulkDelete)

// router.patch('/bulk/restore', authMiddleware.protect, zodValidate(userBulkRestore), userController.bulkRestore)
// router.patch('/:userId/restore', authMiddleware.protect, userController.restoreById)

// router.route('/:userId')
// 	.get(userController.getById)
// 	.patch(zodValidate(userUpdate), userController.updateById)
// 	.delete(userController.deleteById)


