import { Schema, Connection } from "mongoose";
// import { IBranch } from "@/modules/branch/branch.type";
import { getModel } from '@/infrastructure/database/database'
import { ModelCollection } from '@/constants'

const branchSchema = new Schema<any, any>({
	userId: { 
		type: Schema.Types.ObjectId, 
		required: true, 
		ref: ModelCollection.SubdomainUser 
	},
	warehouseId: { 
		type: Schema.Types.ObjectId, 
		required: true, 
		ref: ModelCollection.Warehouse 
	},
	branchName: { 
		type: String, 
		required: true, 
		unique: true,
		trim: true,
		minlength: [2, "Branch name must be at least 2 characters"],
		maxlength: [100, "Branch name must not exceed 100 characters"]
	},
	branchAddress: { 
		type: String, 
		required: true,
		trim: true,
		minlength: [5, "Branch address must be at least 5 characters"],
		maxlength: [500, "Branch address must not exceed 500 characters"]
	},
	branchCode: {
		type: String,
		required: true,
		lowercase: true,
		unique: true,
		trim: true,
		minlength: [5, "Branch code must be exactly 5 characters"],
		maxlength: [5, "Branch code must be exactly 5 characters"],
		match: [/^[a-zA-Z0-9-]{5}$/, "Branch code must be 5 characters (a-z, A-Z, 0-9, -) only"]
	},
	isDeleted: { 
		type: Boolean, 
		default: false 
	},
	isActive: { 
		type: Boolean, 
		default: false 
	},
	plan: { 
		type: Schema.Types.ObjectId, 
		ref: ModelCollection.Plan 
	}
}, { 
	timestamps: true,

  toJSON: {
    virtuals: true,
    transform: function (doc, ret: any) {

      return ret;
    }
  },
})


branchSchema.pre(/^find/, function (next) {
  if (typeof (this as any).where === "function") {
    (this as any).where({ isDeleted: false });
  }
  next();
});

export const getSubdomainBranchModel = (connection: Connection) => {
  // return getModel<IBranch>(connection, ModelCollection.Branch, branchSchema);
  return getModel(connection, ModelCollection.Branch, branchSchema);
};