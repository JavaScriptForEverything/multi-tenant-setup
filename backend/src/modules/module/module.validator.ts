// src/modules/module/module.validator.ts
import { z } from "zod";
import { auditFieldsShape, objectId, zodBase } from '@/shared/validators/base.validator'

export enum ACTION {
  CREATE = "create",
  READ = "read",
  UPDATE = "update",
  DELETE = "delete",
}

export const module = zodBase.extend({
  belongsTo: objectId,
  price: z.number()
    .min(0, "Price must be positive")
    .default(0),
  title: z.string()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must not exceed 200 characters")
    .trim(),
  page: z.string()
    .min(1, "Page is required")
    .max(100, "Page must not exceed 100 characters")
    .regex(/^[a-zA-Z0-9-_/]+$/, "Page can only contain letters, numbers, hyphens, underscores, and slashes"),
  tab: z.number()
    .int("Tab must be an integer")
    .min(0, "Tab must be 0 or greater")
    .default(0),
  actions: z.array(z.nativeEnum(ACTION))
    .min(1, "At least one action is required")
    .refine(
      (actions) => new Set(actions).size === actions.length,
      "Actions must be unique"
    ),
  ...auditFieldsShape,
})

export const moduleCreate = module.pick({ 
  belongsTo: true,
  price: true,
  title: true,
  page: true,
  tab: true,
  actions: true,
})

export const moduleUpdate = z.object({
  price: z.number().min(0).optional(),
  title: z.string().min(3).max(200).trim().optional(),
  page: z.string().min(1).max(100).optional(),
  tab: z.number().int().min(0).optional(),
  actions: z.array(z.nativeEnum(ACTION)).optional(),
  ...auditFieldsShape,
})
.partial()
.refine(
  (data) => Object.keys(data).length > 0, 
  "At least one field must be provided for update"
);

export const moduleDelete = z.object(auditFieldsShape)
export const moduleRestore = z.object(auditFieldsShape)

export const moduleBulkCreate = z.array(moduleCreate)
export const moduleBulkUpdate = z.array(z.object({
  id: objectId, 
  data: moduleUpdate,
}))
export const moduleBulkDelete = z.array(z.object({
  id: objectId, 
  data: moduleDelete, 
}))
export const moduleBulkRestore = z.array(z.object({
  id: objectId, 
  data: moduleRestore, 
}))

export type IModuleCreate = z.infer<typeof moduleCreate>
export type IModuleUpdate = z.infer<typeof moduleUpdate>
export type IModuleDelete = z.infer<typeof moduleDelete>
export type IModuleRestore = z.infer<typeof moduleRestore>

export type IModuleBulkCreate = z.infer<typeof moduleBulkCreate>
export type IModuleBulkUpdate = z.infer<typeof moduleBulkUpdate>
export type IModuleBulkDelete = z.infer<typeof moduleBulkDelete>
export type IModuleBulkRestore = z.infer<typeof moduleBulkRestore>