// src/models/base.model.ts
import type { IBase, IBaseModel } from '@/shared/base/base.type'
import { ClientSession, Query, Schema, Types } from 'mongoose'
import { ModelCollection } from '@/constants'
// import { softDeletePlugin } from '@/models/plugins/softDelete.plugin'


/*
Step-1: add new type in src/types/mongoose.type.ts has available types for base 
Step-2: Add new fields in src/models/base.model.ts
Step-3: Make scheme simple and inherit from baseSchema by yourSchema.add(baseSchema)
*/ 


export const baseSchema = new Schema<IBase, IBaseModel>({
  createdBy: { 
    type: Schema.Types.ObjectId, 
    ref: ModelCollection.User,
    // required: true, 
  },
  updatedBy: { 
    type: Schema.Types.ObjectId, 
    ref: ModelCollection.User,
  },
  deletedBy: { 
    type: Schema.Types.ObjectId, 
    ref: ModelCollection.User,
  },
  restoredBy: { 
    type: Schema.Types.ObjectId, 
    ref: ModelCollection.User,
  },

	isActive: {
		type: Boolean,
		default: true
	},
	isUpdated: {
		type: Boolean,
		default: false
	},
	isDeleted: {
		type: Boolean,
		default: false
	},
	isRestored: {
		type: Boolean,
		default: false
	},

	createdAt: {
		type: Date,
	},
	updatedAt: {
		type: Date,
	},
	deletedAt: {
		type: Date,
	},
	restoredAt: {
		type: Date,
	},
	expiresAt: {
		type: Date,
	},
})


baseSchema.methods.softDelete = async function ( deletedBy: string, options?: { session?: ClientSession }) {
	this.isDeleted = true
	this.deletedBy = deletedBy
	this.deletedAt = new Date()
	return this.save({ session: options?.session })
}

baseSchema.methods.softRestore = async function ( restoredBy: string, options?: { session?: ClientSession }) {
  this.isDeleted = false;
  this.deletedAt = undefined;    
  this.deletedBy = undefined;    
	this.isRestored = true; 
  this.restoredBy = restoredBy;
  this.restoredAt = new Date();
  return this.save({ session: options?.session })
}
