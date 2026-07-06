// src/validators/audit.validator.ts
import { z } from "zod";
import { objectId, zodBase } from '@/shared/validators/base.validator'
import { ModelCollection } from '@/constants'
import { AuditAction } from './audit.type'


export const auditSchema = zodBase.extend({
  // performedBy: objectId,
  // belongsTo: objectId,
  performedBy: z.string(),
  belongsTo: z.string(),
  entity: z.enum(Object.values(ModelCollection) as [string, ...string[]]),
  action: z.nativeEnum(AuditAction),
  reason: z.string().optional(),
  details: z.string().optional(),
  ipAddress: z.string(),
  date: z.date().optional(),
})

export const createAudit = auditSchema.pick({
  performedBy: true,
  belongsTo: true,
  entity: true,
  action: true,
  reason: true,
  details: true,
  ipAddress: true,
})

export type ICreateAudit = z.infer<typeof createAudit>