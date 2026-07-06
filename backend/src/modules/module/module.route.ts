// src/modules/module/module.route.ts
import express from "express";
import { zodValidate } from '@/shared/middlewares'

import { protect } from '@/modules/auth/auth.middleware'
import { 
  moduleCreate, 
  moduleUpdate,
  moduleBulkCreate, 
  moduleBulkDelete, 
  moduleBulkRestore, 
  moduleBulkUpdate, 
} from './module.validator'
import * as moduleController from "./module.controller";

// /api/modules/
export const router = express.Router();

router.route('/')
  .get(moduleController.getAll)
  .post(protect, zodValidate(moduleCreate), moduleController.create)

router.route('/bulk')
  .post(protect, zodValidate(moduleBulkCreate), moduleController.bulkCreate)
  .patch(protect, zodValidate(moduleBulkUpdate), moduleController.bulkUpdate)
  .delete(protect, zodValidate(moduleBulkDelete), moduleController.bulkDelete)

router.patch('/bulk/restore', protect, zodValidate(moduleBulkRestore), moduleController.bulkRestore)
router.patch('/:moduleId/restore', protect, moduleController.restoreById)

router.route('/:moduleId')
  .get(moduleController.getById)
  .patch(protect, zodValidate(moduleUpdate), moduleController.updateById)
  .delete(protect, moduleController.deleteById)