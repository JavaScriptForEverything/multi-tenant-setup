// src/models/audit.model.ts
import { Schema, Connection } from "mongoose";
import { ModelCollection } from '@/constants'
import { baseSchema } from '@/shared/base/base.model'
import { getModel, customTransform  } from '@/infrastructure/database'

import { AuditAction, IAuditDocument, IAuditModel } from './audit.type'


const auditSchema = new Schema<IAuditDocument, IAuditModel>({
	performedBy: {
		type: Schema.Types.ObjectId,
		ref: "User",
		required: true,
		index: true,
	},
	belongsTo: {
		type: Schema.Types.ObjectId,
		required: true,
		index: true,
	},

	entity: {
		type: String, 				// "invoice", "user", "order"
		required: true,
		index: true,
		enum: {
			values: Object.values(ModelCollection),
			message: `field "{PATH}" must be one of: ${Object.values(ModelCollection).join(' | ')}`
		},
	},

	action: {
		type: String,
		enum: {
			values: Object.values(AuditAction),
			message: `field "{PATH}" must be one of: ${Object.values(AuditAction).join(' | ')}`
		},
		required: true,
	},

	reason: {
		type: String,
		default: null,
	},

	details: {
		type: String,
		default: null,
	},

	ipAddress: {
		type: String,
		required: true,
	},

	date: {
		type: Date,
		default: Date.now,
		index: true,
	},
}, { 
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function (doc, ret: any) {
      customTransform(ret, [])
      return ret
    }
  },
})
auditSchema.add(baseSchema) 	

/*
auditSchema.statics.createAudit = async function ( payload: ICreateAudit, options?: { session?: ClientSession }) {
  const body = {
    ...payload,
    date: new Date(),
  }

  return this.create([body], { session: options?.session, })
}
*/

// auditSchema.pre(/^find/, function ( next) {
// 	const self = this as IAuditDocument

// 	self.populate('performedBy updatedBy deletedBy', 'name email profilePicture',)
// 	next()
// })







export const getAuditModel = (connection: Connection) => {
  return getModel<IAuditDocument, IAuditModel>(connection, ModelCollection.Audit, auditSchema)
}
