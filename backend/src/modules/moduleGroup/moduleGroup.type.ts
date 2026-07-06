// src/modules/moduleGroup/moduleGroup.type.ts
import type { Model } from "mongoose";
import type { IBase } from '@/shared/base/base.type'

export interface IModuleGroupDocument extends IBase {

  sl: string;
  name: string;
  title: string;
}

export interface IModuleGroupModel extends Model<IModuleGroupDocument> {
}