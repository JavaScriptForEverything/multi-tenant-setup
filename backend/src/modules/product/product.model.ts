// import { Schema, model, Model } from 'mongoose';
// import { IProduct } from '@/types/product.type';
// // import { IBaseDocument, ModelDocument } from '../types/mongoose.type';
// import { baseSchema } from '@/models/base.model'


// // export interface IProductModel extends Model<IProductDocument> {
// //   findActive(conditions?: any): Promise<IProductDocument[]>;
// //   findOneActive(conditions?: any): Promise<IProductDocument | null>;
// //   findBySKU(tenantId: string, sku: string): Promise<IProductDocument | null>;
// // }

// const productSchema = new Schema<IProduc, any>(
//   {
//     name: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 200
//     },
//     sku: {
//       type: String,
//       required: true,
//       uppercase: true,
//       trim: true,
//       maxlength: 50
//     },
//     description: {
//       type: String,
//       trim: true,
//       maxlength: 1000
//     },
//     category: {
//       type: String,
//       required: true,
//       trim: true,
//       index: true
//     },
//     price: {
//       type: Number,
//       required: true,
//       min: 0,
//     	set: (v: number | null) => v == null ? 0 : v
//     },
//     costPrice: {
//       type: Number,
//       required: true,
//       min: 0,
//     	set: (v: number | null) => v == null ? 0 : v
//     },
//     tenantId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Tenant',
//       required: true,
//       index: true
//     },
//     branchId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Branch',
//       required: true,
//       index: true
//     },
//     supplierId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Supplier'
//     },
//     specifications: {
//       type: Map,
//       of: Schema.Types.Mixed,
//       default: () => new Map()
//     },
//     version: {
//       type: Number,
//       default: 1,
//     	set: (v: number | null) => v == null ? 0 : v
//     },
//     createdBy: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       required: true
//     },
//     updatedBy: {
//       type: Schema.Types.ObjectId,
//       ref: 'User'
//     },
//     // Base fields
//     isActive: {
//       type: Boolean,
//       default: true,
//       index: true
//     },
//     deletedAt: {
//       type: Date,
//       default: null
//     },
//     deletedBy: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       default: null
//     }
//   },
//   {
//     timestamps: true,
//     toJSON: {
//       transform: function (doc, ret) {
//         // delete ret._id;
//         // delete ret.__v;
//         return ret;
//       }
//     }
//   }
// );

// productSchema.add(baseSchema) 	// Add base fields

// // Add indexes and methods...
// productSchema.index({ tenantId: 1, sku: 1 }, { unique: true });
// productSchema.index({ tenantId: 1, name: 'text', description: 'text', sku: 'text' });

// // Static methods
// productSchema.statics.findActive = function (conditions: any = {}) {
//   return this.find({ ...conditions, isActive: true });
// };

// productSchema.statics.findOneActive = function (conditions: any = {}) {
//   return this.findOne({ ...conditions, isActive: true });
// };

// productSchema.statics.findBySKU = function (tenantId: string, sku: string) {
//   return this.findOneActive({ tenantId, sku: sku.toUpperCase() });
// };

// export const Product = model<IProductDocument, IProductModel>('Product', productSchema);