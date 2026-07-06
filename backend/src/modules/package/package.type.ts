import type { Model, Types } from "mongoose";
import { IBase } from '@/shared/base/base.type'



export enum PackageType {
	Starter = "starter",
	Silver = "silver",
	Gold = "gold",
	Platinum = "platinum",
	Custom = "custom",
}
export enum BusinessType {
	General = "general",
	Medicine = "medicine",
	Restaurant = "restaurant",
}


export interface PricingOption {
  durationInMonth: number;
  discount: number;
  branchDiscount: number;
  extraMonths: number;
}

export interface IPackageDocument extends IBase {
  name: PackageType;
  type: BusinessType;

  monthlyPriceBdt: number;
  monthlyPriceUsd: number;
  pricingOptions: PricingOption[];
  adsDiscount: number;

  features: string[]
  role?: Types.ObjectId | any 		// permissionsModule 

  totalSold: number;
  isPopular: boolean;
  hasWebSite: boolean;
}

export interface IPackageModel extends Model<IPackageDocument> { }