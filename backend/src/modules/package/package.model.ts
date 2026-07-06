import { ModelCollection } from '@/constants'
import { getModel, customTransform } from '@/infrastructure/database'
import { Connection, Schema } from 'mongoose'
import { baseSchema } from '@/shared/base/base.model'

import { BusinessType, IPackageDocument, IPackageModel, PackageType } from './package.type'


const pricingOptionSchema = new Schema({
	durationInMonth: { 
		type: Number, 
		required: true,
		default: 0, 
		set: (v: number | null) => v == null ? 0 : v
	},
	discount: { 
		type: Number, 
		required: true, 
		default: 0, 
		set: (v: number | null) => v == null ? 0 : v
	},
	branchDiscount: { 
		type: Number, 
		required: true, 
		default: 0, 
		set: (v: number | null) => v == null ? 0 : v
	},
	extraMonths: { 
		type: Number, 
		required: true,
		default: 0, 
		set: (v: number | null) => v == null ? 0 : v
	}

 }, { 
	_id: false 
})

const packageSchema = new Schema<IPackageDocument, IPackageModel>({
	features: {
		type: [String],
		required: true,
	},
  role: {
    type: Schema.Types.ObjectId,
    ref: ModelCollection.Role,
		// required: true,
  },

	name: {
		type: String,
		required: true,
		trim: true,
		lowercase: true,
		enum: {
			values: Object.values(PackageType),
			message: `field "{PATH}" must be one of: ${Object.values(PackageType).join(' | ')}`
		},
		// default: PackageType.Starter
	},

	type: {
		type: String,
		required: true,
		trim: true,
		lowercase: true,
		enum: {
			values: Object.values(BusinessType),
			message: `field "{PATH}" must be one of: ${Object.values(BusinessType).join(' | ')}`
		},
	},

	monthlyPriceBdt: {
		type: Number, 
		default: 0,
		set: (v: number | null) => v == null ? 0 : v
	},
	monthlyPriceUsd: {
		type: Number, 
		default: 0,
		set: (v: number | null) => v == null ? 0 : v
	},
	pricingOptions: {
		type: [pricingOptionSchema],
		default: [],
	},
	adsDiscount: {
		type: Number,
		default: 0,
		set: (v: number | null) => v == null ? 0 : v
	},

	totalSold: {
		type: Number,
		default: 0,
		set: (v: number | null) => v == null ? 0 : v
	},
	isPopular: {
		type: Boolean,
		default: false,
	},
	hasWebSite: {
		type: Boolean,
		default: false,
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
packageSchema.add(baseSchema) 	// Add base fields


packageSchema.index(
  { name: 1 },
  {
    unique: true,
    partialFilterExpression: {
      isDeleted: false,
    }
  }
)

// Add indexes for better query performance
packageSchema.index({ isPopular: 1 });
packageSchema.index({ hasWebSite: 1 });
packageSchema.index({ type: 1 });
packageSchema.index({ 'pricingOptions.durationInMonth': 1 });




// add a virtual property to total price
packageSchema.virtual('totalPrice').get(function (this: IPackageDocument) {
	return this.monthlyPriceBdt
})

packageSchema.index({ name: 1, type: 1 }, { unique: true })

export const getPackageModel = (connection: Connection) => {
  return getModel(connection, ModelCollection.Package, packageSchema)
};
