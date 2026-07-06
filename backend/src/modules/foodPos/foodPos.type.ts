import { IImage } from '@/shared/types/common.type'
import { Types } from "mongoose";
// import { IAccount } from "@/app/modules/account/account/account.interface";
// import { ISubdomainUser } from "@/app/modules/subdomainUser/subdomainUser.interface";
// import { IAddOn, IRecipe } from "@/app/modules/recipe/recipe.interface";
// import { ICustomer } from "../customer/customer.interface";
// import { IFoodSize } from "../foodSize/foodSize.interface";

export type OrderPlatform =
  | "foodpanda"
  | "pathao"
  | "hungrynaki"
  | "uber-eats"
  | "shohoz-food"
  | "Foodi"
  | "other";

export interface IFoodCustomization {
  id?: string | Types.ObjectId;
  name: string;
}

export interface IFoodItem {
  // id: string | Types.ObjectId | IRecipe;
  name: string;
  price: number;
  discount: number,
  quantity: number;
  totalAmount: number;
  image?: IImage;
  // addons?: IAddOn[];
  customizations?: IFoodCustomization[];
  // foodSize: string | Types.ObjectId | IFoodSize;
  // selectedSize: IFoodSize;
}

export interface IBillInfo {
  subtotal: number;
  otherCharge: number;
  discount: number;
  vat: number;
  grandTotal: number;
  sc: number;
  sd: number;
  shippingCharge: number;
}

export interface IPayments {
  // accountNo: Types.ObjectId | IAccount;
  amount: number
  receivedAmount?: number,
  changeAmount?: number,
}



export interface IFoodPos {
  branch: Types.ObjectId 
  orderFrom: "dine-in" | "takeaway" | "online";
  invoiceNumber: string;
  orderId: string;
  date: Date;
  // customerId: Types.ObjectId | ICustomer;
  customerName: Types.ObjectId | string;
  customerNumber?: string;
  tableNumber?: string;
  platform?: OrderPlatform;
  isPriority: boolean;
  note: string;
  food: IFoodItem[];
  // user?: Types.ObjectId | ISubdomainUser;
  billInfo?: IBillInfo;
  isPaid: boolean,
  orderStatus: "hold" | "in-progress" | "preparing" | "prepared" | "assigned" | "served" | "canceled" | "completed" | "reject" | "done";
  payments: IPayments[];
  isDeleted: boolean;
  holdDate?: Date;
  isOnline: boolean;
  shipping?: string,
  couponCode?: string,
  shippingArea: string,
  // rider?: Types.ObjectId | ISubdomainUser; // Add this field
  IsReduceIngredient: boolean


  specialInstructions?: string;
}