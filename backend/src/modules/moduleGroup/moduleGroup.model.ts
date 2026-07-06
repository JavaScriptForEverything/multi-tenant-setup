// src/modules/moduleGroup/moduleGroup.model.ts
import { Connection, Schema } from "mongoose";
import { ModelCollection } from '@/constants'
import { getModel, customTransform } from '@/infrastructure/database'
import { baseSchema } from '@/shared/base/base.model'

import type { IModuleGroupDocument, IModuleGroupModel } from './moduleGroup.type'

/*

{
	"createdBy": "6864b705670e65539cafaaf5",
	"sl": "sl",
	"name": "name",
	"title": "title",
}
*/

const moduleGroupSchema = new Schema<IModuleGroupDocument, IModuleGroupModel>({

	sl: { 
		type: String, 
		required: true ,
		trim: true,
		lowercase: true,
	},
	name: { 
		type: String, 
		required: true,
		trim: true,
		lowercase: true,
		max: [100, "name must not exceed 100 characters"]
	},
	title: { 
		type: 
		String, 
		required: true,
		trim: true,
		max: [100, "Title must not exceed 100 characters"]
	},

}, { 
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function (doc, ret: any) {
      customTransform(ret, [])
      return ret;
    }
  },
})
moduleGroupSchema.add(baseSchema) 	// Add base fields

// SoftDelete: Step-1: Use partial unique indexes that only apply to non-deleted documents
moduleGroupSchema.index(
  { sl: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isDeleted: false,
    }
  }
);

moduleGroupSchema.index(
  { name: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isDeleted: false,
    }
  }
)





// moduleGroupSchema.pre(/^find/, function(next) {
// 	const self = this as IModuleGroupDocument

// 	self.populate('createdBy updatedBy deletedBy', 'name email profilePicture',)

// 	next()
// })



export const getModuleGroupModel = (connection: Connection) => {
  return getModel(connection, ModelCollection.ModuleGroup, moduleGroupSchema);
};
