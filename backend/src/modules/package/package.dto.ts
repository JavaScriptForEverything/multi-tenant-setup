// src/modules/package/package.dto.ts
import { filterObjectByArray } from '@/shared/utils'
import { 
  IPackageCreate, 
  IPackageUpdate,
  IPackageFeatureAdd,
  IPackageFeatureRemove,
  IPackageFeaturesSet,
  IPackagePricingAdd,
  IPackagePricingRemove,
  IPackagePricingToggle,
  IPackagePricingSet,
  IPackageDelete,
  IPackageRestore 
} from './package.validator'


// POST /api/packages
export const filterCreateBody = (body: IPackageCreate) => {
  const allowedFields = [
    'name',
    'type',
    'monthlyPriceBdt',
    'monthlyPriceUsd',
    'pricingOptions',
    'adsDiscount',
    'features',
    'role',
    'totalSold',
    'isPopular',
    'hasWebSite',
    'reason',
    'details',
  ]
  
  return filterObjectByArray(body, allowedFields)
}

// PATCH /api/packages/:packageId
export const filterUpdateBody = (body: IPackageUpdate) => {
  const allowedFields = [
    'name',
    'type',
    'monthlyPriceBdt',
    'monthlyPriceUsd',
    'pricingOptions',
    'adsDiscount',
    'features',
    'role',
    'totalSold',
    'isPopular',
    'hasWebSite',
    'reason',
    'details',
  ]
  
  return filterObjectByArray(body, allowedFields)
}

// Feature management
export const filterFeatureAddBody = (body: IPackageFeatureAdd) => {
  const allowedFields = ['feature', 'reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

export const filterFeatureRemoveBody = (body: IPackageFeatureRemove) => {
  const allowedFields = ['feature', 'reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

export const filterFeaturesSetBody = (body: IPackageFeaturesSet) => {
  const allowedFields = ['features', 'reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

// Pricing management
export const filterPricingAddBody = (body: IPackagePricingAdd) => {
  const allowedFields = ['pricingOption', 'reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

export const filterPricingRemoveBody = (body: IPackagePricingRemove) => {
  const allowedFields = ['durationInMonth', 'reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

export const filterPricingToggleBody = (body: IPackagePricingToggle) => {
  const allowedFields = ['pricingOption', 'reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

export const filterPricingSetBody = (body: IPackagePricingSet) => {
  const allowedFields = ['pricingOptions', 'reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

// Delete/Restore
export const filterDeleteBody = (body: IPackageDelete) => {
  const allowedFields = ['reason', 'details']
  return filterObjectByArray(body, allowedFields)
}

export const filterRestoreBody = (body: IPackageRestore) => {
  const allowedFields = ['reason', 'details']
  return filterObjectByArray(body, allowedFields)
}