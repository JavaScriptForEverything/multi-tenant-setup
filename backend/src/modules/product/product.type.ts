import { Types } from 'mongoose';
import { IBaseModel } from '@/shared/base/base.type';

// All interfaces now extend IBaseModel (without Document conflicts)
export interface ITenant extends IBaseModel {
  name: string;
  subdomain?: string;
  domain?: string;
  settings: Record<string, any>;
}

export interface IPermission {
  resource: EResource;
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
}

export interface IRole extends IBaseModel {
  name: string;
  description?: string;
  tenantId: Types.ObjectId;
  branchId?: Types.ObjectId;
  permissions: IPermission[];
  isSystem: boolean;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
}

export interface IUserBranch {
  branch: Types.ObjectId;
  roles: Types.ObjectId[];
  assignedAt: Date;
  assignedBy: Types.ObjectId;
}

export interface IUser extends IBaseModel {
  email: string;
  password: string;
  tenantId: Types.ObjectId;
  updatedBy: Types.ObjectId;
  branches: IUserBranch[];
  profile: {
    firstName: string;
    lastName: string;
    phone?: string;
    avatar?: string;
  };
  lastLoginAt?: Date;
  loginAttempts: number;
  lockUntil?: Date;
}

export interface IBranch extends IBaseModel {
  name: string;
  code: string;
  tenantId: Types.ObjectId;
  address: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
  };
  contact: {
    phone?: string;
    email?: string;
  };
}

export interface IProduct extends IBaseModel {
  name: string;
  sku: string;
  description?: string;
  category: string;
  price: number;
  costPrice: number;
  tenantId: Types.ObjectId;
  branchId: Types.ObjectId;
  supplierId?: Types.ObjectId;
  specifications: Record<string, any>;
  version: number;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
}

export interface ISupplier extends IBaseModel {
  name: string;
  code: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
  };
  taxId?: string;
  paymentTerms: number;
  tenantId: Types.ObjectId;
  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
}

// Update IAuditLog to accept both string and ObjectId
export interface IAuditLog extends IBaseModel {
  tenantId: Types.ObjectId | string;
  userId: Types.ObjectId | string;
  action: string;
  resource: string;
  resourceId?: Types.ObjectId | string;
  description: string;
  ip: string;
  userAgent: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

// ... rest of your interfaces remain the same
export interface IJWTPayload {
  userId: string;
  tenantId: string;
  email: string;
  branches: string[];
  permissions: string[];
  iat?: number;
  exp?: number;
}

export interface ILoginAttempt {
  success: boolean;
  userId?: string;
  email: string;
  ip: string;
  userAgent: string;
  timestamp: Date;
  failureReason?: string;
}

export interface IApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
  message?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export enum EResource {
  USER = 'user',
  BRANCH = 'branch',
  PRODUCT = 'product',
  ORDER = 'order',
  INVENTORY = 'inventory',
  REPORT = 'report',
  SETTINGS = 'settings',
  FINANCIAL = 'financial',
  SUPPLIER = 'supplier',
  CUSTOMER = 'customer',
  PAYMENT = 'payment'
}

export enum EAction {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete'
}