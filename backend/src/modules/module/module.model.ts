// /src/models/module.model.ts
import { Connection, Schema } from "mongoose"
import { ModelCollection } from '@/constants'
import { getModel, customTransform } from '@/infrastructure/database'
import { baseSchema } from '@/shared/base/base.model'

import { IModuleDocument, IModuleModel, ACTION } from './module.type'

/*
{
  "belongsTo": "6864b705670e65539cafaaf6",
  "price": 500,
  "title": "About Page Module",
  "page": "/about",
  "tab": 1,
  "actions": ["create", "read", "update", "delete"]
}
*/

const moduleSchema = new Schema<IModuleDocument, IModuleModel>({
  belongsTo: { 
    type: Schema.Types.ObjectId, 
    ref: ModelCollection.ModuleGroup,
    required: true 
  },
  price: { 
    type: Number, 
    default: 0,
    set: (v: number | null) => v == null ? 0 : v
  },
  title: { 
    type: String, 
    required: true 
  },
  page: { 
    type: String, 
    required: true,
  },
  tab: { 
    type: Number, 
    required: true ,
		// unique: true,
		default: 0,
    set: (v: number | null) => v == null ? 0 : v
  },
  actions: [{ 
    type: String, 
    // enum: Object.values(ACTION), 
    enum: {
      values: Object.values(ACTION),
      message: `field "{PATH}" must be one of: ${Object.values(ACTION).join(' | ')}`
    },
    required: true 
  }],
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
moduleSchema.add(baseSchema) 	// Add base fields

// tab uniqueness per belongsTo + page
moduleSchema.index({ belongsTo: 1, page: 1, tab: 1 }, {
	unique: true,
	partialFilterExpression: {
		isDeleted: false
	},
})


// moduleSchema.pre(/^find/, function(next) {
// 	const self = this as IModuleDocument

// 	self.populate('createdBy', "name email profilePicture")
// 	self.populate('belongsTo', "sl name title")

// 	next()
// })




export const getModuleModel = (connection: Connection) => {
  return getModel(connection, ModelCollection.Module, moduleSchema)
}
