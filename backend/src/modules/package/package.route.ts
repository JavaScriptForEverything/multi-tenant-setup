// src/modules/package/package.route.ts
import express from "express";
import { protect } from "@/modules/auth";
import { zodValidate } from '@/shared/middlewares'

import { 
  packageBulkRestore, 
  packageCreate, 
  packageUpdate, 
  packageBulkCreate, 
  packageBulkUpdate, 
  packageBulkDelete,
  packageFeatureAdd,
  packageFeatureRemove,
  packageFeaturesSet,
  packagePricingAdd,
  packagePricingRemove,
  packagePricingToggle,
  packagePricingSet
} from './package.validator'
import * as packageController from "./package.controller";



// /api/packages/
export const router = express.Router();

// Main CRUD routes
router.route('/')
  .get(packageController.getAll)
  .post(protect, zodValidate(packageCreate), packageController.create)

router.route('/bulk')
  .post(protect, zodValidate(packageBulkCreate), packageController.bulkCreate)
  .patch(protect, zodValidate(packageBulkUpdate), packageController.bulkUpdate)
  .delete(protect, zodValidate(packageBulkDelete), packageController.bulkDelete)

router.patch('/bulk/restore', protect, zodValidate(packageBulkRestore), packageController.bulkRestore)
router.patch('/:packageId/restore', protect, packageController.restoreById)

router.route('/:packageId')
  .get(packageController.getById)
  .patch(protect, zodValidate(packageUpdate), packageController.updateById)
  .delete(protect, packageController.deleteById)

// Feature management routes
router.post('/:packageId/add-feature', protect, zodValidate(packageFeatureAdd), packageController.addFeature)
router.delete('/:packageId/remove-feature', protect, zodValidate(packageFeatureRemove), packageController.removeFeature)
router.post('/:packageId/set-features', protect, zodValidate(packageFeaturesSet), packageController.setFeatures)

// Pricing option management routes
router.post('/:packageId/add-pricing', protect, zodValidate(packagePricingAdd), packageController.addPricingOption)
router.delete('/:packageId/remove-pricing', protect, zodValidate(packagePricingRemove), packageController.removePricingOption)
router.patch('/:packageId/toggle-pricing', protect, zodValidate(packagePricingToggle), packageController.togglePricingOption)
router.post('/:packageId/set-pricing', protect, zodValidate(packagePricingSet), packageController.setPricingOptions)