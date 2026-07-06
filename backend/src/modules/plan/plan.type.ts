// /src/types/plan.type.ts
import { Model, Types } from "mongoose";
import { IBase } from '@/shared/base/base.type'

export interface IPlanDocument extends IBase {
  package: Types.ObjectId 
  branch: Types.ObjectId 
  shop: Types.ObjectId // IBranch;
  previousPlans?: Types.ObjectId[] 
  payments: Types.ObjectId[]

  price: number;
  duration: number;
  expireDate?: string;
  paymentDate?: string;

  isBDT: boolean
  isBranchAssign: boolean;
  isAllowAds: boolean;
  isNewPlan: boolean;

  // payments: {
  //   tranId: string;
  //   paid: boolean;
  //   amount: number;
  //   paymentDate?: string;
  //   fromDate?: string;
  //   toDate?: string;
  //   isActive?: boolean;
  // }[]
}


export interface IPlanModel extends Model<IPlanDocument> { }