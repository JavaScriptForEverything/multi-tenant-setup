// src/modules/moduleGroup/moduleGroup.route.ts
import express from "express";
import { protect } from "@/modules/auth";
import { zodValidate } from '@/shared/middlewares'

import * as moduleGroupController from "./moduleGroup.controller";
import { 
	moduleGroupCreate, 
	moduleGroupUpdate,

	moduleGroupBulkCreate, 
	moduleGroupBulkDelete, 
	moduleGroupBulkRestore, 
	moduleGroupBulkUpdate, 
} from './moduleGroup.validator'



// /api/module-groups/
export const router = express.Router();

router.route('/')
  .get(moduleGroupController.getAll)
  .post(protect, zodValidate(moduleGroupCreate), moduleGroupController.create)

router.route('/bulk')
	.post(protect, zodValidate(moduleGroupBulkCreate), moduleGroupController.bulkCreate)
	.patch(protect, zodValidate(moduleGroupBulkUpdate), moduleGroupController.bulkUpdate)
	.delete(protect,zodValidate(moduleGroupBulkDelete), moduleGroupController.bulkDelete)

router.patch('/bulk/restore', protect, zodValidate(moduleGroupBulkRestore), moduleGroupController.bulkRestore)
router.patch('/:moduleGroupId/restore', protect, moduleGroupController.restoreById)

// router.use(protect, authorize)
router.route('/:moduleGroupId')
  .get(moduleGroupController.getById)
  .patch( protect, zodValidate(moduleGroupUpdate), moduleGroupController.updateById)
  .delete(protect, moduleGroupController.deleteById)

