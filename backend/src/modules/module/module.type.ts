// /src/types/module.type.ts
import type { Model, Types } from "mongoose";
import type { IBase } from '@/shared/base/base.type'


// export type IPermission = 'create' | 'read' | 'update' | 'delete'
export enum ACTION {
	CREATE = "create",
	READ = "read",
	UPDATE = "update",
	DELETE = "delete",
}

export interface IModuleDocument extends IBase {
  belongsTo: Types.ObjectId 
  price: number

	title: string
  page: string
  tab: number
  actions: ACTION[]
}

export interface IModuleModel extends Model<IModuleDocument> { }

