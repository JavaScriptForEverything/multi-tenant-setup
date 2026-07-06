// src/modules/role/role.route.ts
import express from "express"
import { protect } from "@/modules/auth"
import { zodValidate } from '@/shared/middlewares'

import { 
  roleBulkRestore, 
  roleCreate, 
  roleUpdate, 
  roleBulkCreate, 
  roleBulkUpdate, 
  roleBulkDelete,
  roleModuleAdd,
  roleModuleRemove,
  roleModuleToggle,
  roleModulesSet
} from './role.validator'
import * as roleController from "./role.controller"

export const router = express.Router()

// Main CRUD routes
router.route('/')
  .get(protect, roleController.getAll)
  .post(protect, zodValidate(roleCreate), roleController.create)

router.route('/bulk')
  .post(protect, zodValidate(roleBulkCreate), roleController.bulkCreate)
  .patch(protect, zodValidate(roleBulkUpdate), roleController.bulkUpdate)
  .delete(protect, zodValidate(roleBulkDelete), roleController.bulkDelete)

router.patch('/bulk/restore', protect, zodValidate(roleBulkRestore), roleController.bulkRestore)
router.patch('/:roleId/restore', protect, roleController.restoreById)

router.route('/:roleId')
  .get(protect, roleController.getById)
  .patch(protect, zodValidate(roleUpdate), roleController.updateById)
  .delete(protect, roleController.deleteById)

// Module management routes
router.post('/:roleId/add-module', protect, zodValidate(roleModuleAdd), roleController.addModule)
router.delete('/:roleId/remove-module', protect, zodValidate(roleModuleRemove), roleController.removeModule)
router.patch('/:roleId/toggle-module', protect, zodValidate(roleModuleToggle), roleController.toggleModule)
router.post('/:roleId/set-modules', protect, zodValidate(roleModulesSet), roleController.setModules)



// import express from "express"
// import * as authMiddleware from "@/shared/middlewares/auth.middleware"
// import * as roleController from "@/modules/role/role.controller"

// export const router = express.Router()

// // Main CRUD routes
// router.route('/')
//   .get(roleController.getAll)
//   .post(
// 		// authMiddleware.protect, 
// 		roleController.create)

// router.route('/bulk')
// 	.post(authMiddleware.protect, roleController.bulkCreate)
// 	.patch(authMiddleware.protect, roleController.bulkUpdate)
// 	.delete(authMiddleware.protect, roleController.bulkDelete)

// router.route('/:roleId')
//   .get(roleController.getById)
//   .patch(authMiddleware.protect, roleController.updateById)
//   .delete(authMiddleware.protect, roleController.deleteById)

// // Module management routes
// router.route('/:roleId/add-module')
//   .post(authMiddleware.protect, roleController.addModule)

// router.route('/:roleId/remove-module')
//   .delete(authMiddleware.protect, roleController.removeModule)

// router.route('/:roleId/toggle-module')
//   .patch(authMiddleware.protect, roleController.toggleModule)

// router.route('/:roleId/set-modules')
//   .post(authMiddleware.protect, roleController.setModules)