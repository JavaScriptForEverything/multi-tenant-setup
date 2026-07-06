// src/modules/package/package.validator.ts
import { z } from "zod";
import { auditFieldsShape, objectId, zodBase } from '@/shared/validators/base.validator'
import { PackageType, BusinessType } from './package.type'


const pricingOptionSchema = z.object({
  durationInMonth: z.number()
    .min(0, "Duration must be at least 0 months")
    .default(0),
  discount: z.number()
    .min(0, "Discount must be at least 0%")
    .max(100, "Discount cannot exceed 100%")
    .default(0),
  branchDiscount: z.number()
    .min(0, "Branch discount must be at least 0%")
    .max(100, "Branch discount cannot exceed 100%")
    .default(0),
  extraMonths: z.number()
    .min(0, "Extra months must be at least 0")
    .default(0),
})

export const packageSchema = zodBase.extend({
  name: z.nativeEnum(PackageType),
  type: z.nativeEnum(BusinessType),
  
  monthlyPriceBdt: z.number()
    .min(0, "Monthly price BDT must be at least 0")
    .default(0),
  monthlyPriceUsd: z.number()
    .min(0, "Monthly price USD must be at least 0")
    .default(0),
  
  pricingOptions: z.array(pricingOptionSchema)
    .optional()
    .default([]),
  
  adsDiscount: z.number()
    .min(0, "Ads discount must be at least 0%")
    .max(100, "Ads discount cannot exceed 100%")
    .default(0),
  
  features: z.array(z.string()
    .min(1, "Feature must be at least 1 character")
    .max(200, "Feature must not exceed 200 characters")
    .trim()
  ).optional()
  .default([]),
  
  role: objectId.optional(),
  
  totalSold: z.number()
    .min(0, "Total sold must be at least 0")
    .default(0),
  
  isPopular: z.boolean().default(false),
  hasWebSite: z.boolean().default(false),
  
  ...auditFieldsShape,
})

// Create validation
export const packageCreate = packageSchema.pick({
  name: true,
  type: true,
  monthlyPriceBdt: true,
  monthlyPriceUsd: true,
  pricingOptions: true,
  adsDiscount: true,
  features: true,
  role: true,
  totalSold: true,
  isPopular: true,
  hasWebSite: true,
  reason: true,
  details: true,
})

// Update validation
export const packageUpdate = packageSchema.pick({
  name: true,
  type: true,
  monthlyPriceBdt: true,
  monthlyPriceUsd: true,
  pricingOptions: true,
  adsDiscount: true,
  features: true,
  role: true,
  totalSold: true,
  isPopular: true,
  hasWebSite: true,
  reason: true,
  details: true,
}).partial()
.refine(
  (data) => Object.keys(data).length > 0, 
  "At least one field must be provided for update"
)

// Feature management validators
export const packageFeatureAdd = z.object({
  feature: z.string()
    .min(1, "Feature must be at least 1 character")
    .max(200, "Feature must not exceed 200 characters")
    .trim(),
  reason: z.string().optional(),
  details: z.string().optional(),
})

export const packageFeatureRemove = z.object({
  feature: z.string()
    .min(1, "Feature must be at least 1 character")
    .max(200, "Feature must not exceed 200 characters")
    .trim(),
  reason: z.string().optional(),
  details: z.string().optional(),
})

export const packageFeaturesSet = z.object({
  features: z.array(z.string()
    .min(1, "Feature must be at least 1 character")
    .max(200, "Feature must not exceed 200 characters")
    .trim()
  ),
  reason: z.string().optional(),
  details: z.string().optional(),
})

// Pricing option management validators
export const packagePricingAdd = z.object({
  pricingOption: pricingOptionSchema,
  reason: z.string().optional(),
  details: z.string().optional(),
})

export const packagePricingRemove = z.object({
  durationInMonth: z.number()
    .min(0, "Duration must be at least 0 months"),
  reason: z.string().optional(),
  details: z.string().optional(),
})

export const packagePricingToggle = z.object({
  pricingOption: pricingOptionSchema,
  reason: z.string().optional(),
  details: z.string().optional(),
})

export const packagePricingSet = z.object({
  pricingOptions: z.array(pricingOptionSchema),
  reason: z.string().optional(),
  details: z.string().optional(),
})

// Delete/Restore
export const packageDelete = z.object(auditFieldsShape)
export const packageRestore = z.object(auditFieldsShape)

// Bulk operations
export const packageBulkCreate = z.array(packageCreate)
export const packageBulkUpdate = z.array(z.object({
  id: objectId,
  data: packageUpdate,
}))
export const packageBulkDelete = z.array(z.object({
  id: objectId,
  data: packageDelete,
}))
export const packageBulkRestore = z.array(z.object({
  id: objectId,
  data: packageRestore,
}))

// Types
export type IPackageCreate = z.infer<typeof packageCreate>
export type IPackageUpdate = z.infer<typeof packageUpdate>
export type IPackageFeatureAdd = z.infer<typeof packageFeatureAdd>
export type IPackageFeatureRemove = z.infer<typeof packageFeatureRemove>
export type IPackageFeaturesSet = z.infer<typeof packageFeaturesSet>
export type IPackagePricingAdd = z.infer<typeof packagePricingAdd>
export type IPackagePricingRemove = z.infer<typeof packagePricingRemove>
export type IPackagePricingToggle = z.infer<typeof packagePricingToggle>
export type IPackagePricingSet = z.infer<typeof packagePricingSet>
export type IPackageDelete = z.infer<typeof packageDelete>
export type IPackageRestore = z.infer<typeof packageRestore>

export type IPackageBulkCreate = z.infer<typeof packageBulkCreate>
export type IPackageBulkUpdate = z.infer<typeof packageBulkUpdate>
export type IPackageBulkDelete = z.infer<typeof packageBulkDelete>
export type IPackageBulkRestore = z.infer<typeof packageBulkRestore>

export type IPricingOption = z.infer<typeof pricingOptionSchema>