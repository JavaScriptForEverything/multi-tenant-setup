// src/modules/moduleGroup/moduleGroup.validator.ts
import { z } from "zod";
import { auditFieldsShape, objectId, zodBase } from '@/shared/validators/base.validator'


export const moduleGroup = zodBase.extend({
  sl: z.string()
    .min(1, "SL is required")
    .max(50, "SL must not exceed 50 characters")
    .regex(/^[a-z0-9-_]+$/, "SL can only contain lowercase letters, numbers, hyphens, and underscores")
    .transform(val => val.toLowerCase()), 
  name: z.string()
    .min(3, "Name must be at least 3 characters")
    .max(100, "Name must not exceed 100 characters")
    .transform(val => val.toLowerCase()), // Ensure lowercase like schema
  title: z.string()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title must not exceed 100 characters")
    .trim(),

  ...auditFieldsShape,
})

export const moduleGroupCreate = moduleGroup.pick({ 
  sl: true,
  name: true,
  title: true,
})
// .strict();

export const moduleGroupUpdate = z.object({
  title: z.string().min(3).max(100).trim().optional(),
  ...auditFieldsShape,
})
.partial() 						// Make entire object optional - if empty body, don't throw error
// .refine(
//   (data) => Object.keys(data).length > 0, 
//   "At least one field must be provided for update"
// );

export const moduleGroupDelete = z.object(auditFieldsShape)
export const moduleGroupRestore = z.object(auditFieldsShape)


export const moduleGroupBulkCreate = z.array(moduleGroupCreate)
export const moduleGroupBulkUpdate = z.array(z.object({
  id: objectId, 
  data: moduleGroupUpdate,
}))
export const moduleGroupBulkDelete = z.array(z.object({
  id: objectId, 
  data: moduleGroupDelete, 
}))
export const moduleGroupBulkRestore = z.array(z.object({
  id: objectId, 
  data: moduleGroupRestore, 
}))


export type IModuleGroupCreate = z.infer<typeof moduleGroupCreate>
export type IModuleGroupUpdate = z.infer<typeof moduleGroupUpdate>
export type IModuleGroupDelete = z.infer<typeof moduleGroupDelete>
export type IModuleGroupRestore = z.infer<typeof moduleGroupRestore>

export type IModuleGroupBulkCreate = z.infer<typeof moduleGroupBulkCreate>
export type IModuleGroupBulkUpdate = z.infer<typeof moduleGroupBulkUpdate>
export type IModuleGroupBulkDelete = z.infer<typeof moduleGroupBulkDelete>
export type IModuleGroupBulkRestore = z.infer<typeof moduleGroupBulkRestore>