import { ModelCollection } from '@/constants'
import { getModel, customTransform } from '@/infrastructure/database'
import { type Connection, Schema } from 'mongoose'
import { baseSchema } from '@/shared/base/base.model'

import type { IRoleDocument, IRoleModel } from './role.type'


const roleSchema = new Schema<IRoleDocument, IRoleModel>({
	name: {
		type: String,
		required: true,
	},
	description: {
		type: String
	},
	modules: [{
		module: {
			type: Schema.Types.ObjectId,
			ref: ModelCollection.Module,
			required: true,
		},
		assignedBy: {
			type: Schema.Types.ObjectId,
			ref: ModelCollection.User,
			required: true,
		},
    assignedAt: {
      type: Date,
      default: Date.now
    }
	}]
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
roleSchema.add(baseSchema) 	// Add base fields

roleSchema.index(
  { name: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isDeleted: false,
    }
  }
)


// roleSchema.pre(/^find/, function(this: IRoleDocument, next) {

// 	// make sure UserModel, ModuleModel, ModuleGroupModel are added in controller, on all get*
// 	this.populate('createdBy', "name email profilePicture")
// 	this.populate('modules.assignedBy', 'name email profilePicture')
//   // this.populate('modules.module', 'name title sl')
//   this.populate('modules.module')


// 	next()
// })


export const getRoleModel = (connection: Connection) => {
  return getModel(connection, ModelCollection.Role, roleSchema)
}
