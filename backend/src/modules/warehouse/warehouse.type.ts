import type { Types } from "mongoose";

export interface IWarehouse {
  userId: Types.ObjectId 
  warehouseName: string;
  warehouseAddress: string;
  phone: string;
  email: string;
  isDeleted: boolean;
}
