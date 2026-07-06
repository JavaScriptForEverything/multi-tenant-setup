import type { Model, Types } from "mongoose";
import type { IBase } from '@/shared/base/base.type'

interface IRoleModule {
	assignedBy: Types.ObjectId
	module: Types.ObjectId
	assignedAt: Date
}

export interface IRoleDocument extends IBase {
  name: string
  description?: string
  modules: IRoleModule[]
}


export interface IRoleModel extends Model<IRoleDocument> {
  // Static methods if needed
}
