// src/modules/role/role.validator.ts
import { z } from "zod";
import { auditFieldsShape, objectId, zodBase } from '@/shared/validators/base.validator'

export const role = zodBase.extend({
  name: {
    type: z.string()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must not exceed 100 characters")
      .trim(),
    required: true,
  },
  description: z.string()
    .max(500, "Description must not exceed 500 characters")
    .trim()
    .optional(),
  
  modules: z.array(z.object({
    module: objectId,
    assignedBy: objectId,
    assignedAt: z.coerce.date().default(() => new Date()),
  })).optional().default([]),

  ...auditFieldsShape,
});

// Create validation
export const roleCreate = role.pick({
  name: true,
  description: true,
  reason: true,
  details: true,
});

// Update validation
export const roleUpdate = role.pick({
  name: true,
  description: true,
  reason: true,
  details: true,
}).partial()
.refine(
  (data) => Object.keys(data).length > 0, 
  "At least one field must be provided for update"
);

// Module management validators
export const roleModuleAdd = z.object({
  moduleId: objectId,
  reason: z.string().optional(),
  details: z.string().optional(),
});

export const roleModuleRemove = z.object({
  moduleId: objectId,
  reason: z.string().optional(),
  details: z.string().optional(),
});

export const roleModuleToggle = z.object({
  moduleId: objectId,
  reason: z.string().optional(),
  details: z.string().optional(),
});

export const roleModulesSet = z.object({
  moduleIds: z.array(objectId),
  reason: z.string().optional(),
  details: z.string().optional(),
});

// Delete/Restore
export const roleDelete = z.object(auditFieldsShape);
export const roleRestore = z.object(auditFieldsShape);

// Bulk operations
export const roleBulkCreate = z.array(roleCreate);
export const roleBulkUpdate = z.array(z.object({
  id: objectId,
  data: roleUpdate,
}));
export const roleBulkDelete = z.array(z.object({
  id: objectId,
  data: roleDelete,
}));
export const roleBulkRestore = z.array(z.object({
  id: objectId,
  data: roleRestore,
}));

// Types
export type IRoleCreate = z.infer<typeof roleCreate>;
export type IRoleUpdate = z.infer<typeof roleUpdate>;
export type IRoleModuleAdd = z.infer<typeof roleModuleAdd>;
export type IRoleModuleRemove = z.infer<typeof roleModuleRemove>;
export type IRoleModuleToggle = z.infer<typeof roleModuleToggle>;
export type IRoleModulesSet = z.infer<typeof roleModulesSet>;
export type IRoleDelete = z.infer<typeof roleDelete>;
export type IRoleRestore = z.infer<typeof roleRestore>;

export type IRoleBulkCreate = z.infer<typeof roleBulkCreate>;
export type IRoleBulkUpdate = z.infer<typeof roleBulkUpdate>;
export type IRoleBulkDelete = z.infer<typeof roleBulkDelete>;
export type IRoleBulkRestore = z.infer<typeof roleBulkRestore>;