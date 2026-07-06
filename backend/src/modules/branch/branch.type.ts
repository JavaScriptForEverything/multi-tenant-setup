import { Types } from "mongoose";
import { IBase } from '@/shared/base/base.type'

export interface IBranchDocument extends IBase {
  warehouseId: Types.ObjectId 
  plan: Types.ObjectId 

  branchName: string;
  branchAddress: string;
  branchCode: string;
  isDeleted: boolean;
  isActive: boolean;
}
