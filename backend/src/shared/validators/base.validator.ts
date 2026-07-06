// src/shared/validators/base.validator.ts
import { Types } from 'mongoose';
import { z } from "zod";

export const objectId = z.string()
  .refine((val) => Types.ObjectId.isValid(val), { message: 'Invalid ObjectId' })
  // .transform((val) => new Types.ObjectId(val)) 						// [1] convert string to Types.ObjectId automatically


export const auditFields = z.object({
  reason: z.string().max(255).optional(),
  details: z.string().max(5000).optional(),
})
export const auditFieldsShape = auditFields.shape


export const zodBase = z.object({
	createdBy: objectId.optional(),
	updatedBy: objectId.optional(),
	deletedBy: objectId.optional(),

	isActive: z.boolean().default(true),
	isUpdated: z.boolean().default(false),
	isDeleted: z.boolean().default(false),

	deletedAt: z.date().optional(),
})
