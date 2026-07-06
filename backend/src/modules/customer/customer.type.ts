import type { Types, Model } from "mongoose";
import type { IGender } from '@/shared/types/common.type'
import type { IBase } from '@/shared/base/base.type'

export interface ICustomerDocument extends IBase {
  roleName: "customer";

  name: string;
  phone: string;
  password: string;
  newPassword?: string;

  email?: string;
  dateOfBirth?: string;
  gender: IGender

  creditLimit: number;
  taxNumber: string;
  totalAmount: number;
  totalPaid: number;
  profilePicture?: string;
  country?: string;
  city?: string;
  address?: string;
  shippingCountry?: string;
  shippingCity?: string;
  shippingAddress?: string;

  isVerified: boolean;
}

export interface ICustomerModel extends Model<ICustomerDocument> {
  // Static methods if needed
}