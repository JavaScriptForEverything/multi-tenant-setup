// src/types/base.type.ts
import type { ClientSession, Document, Model, Types } from 'mongoose';

export interface IBase extends Document {
  id: string;
  _id: Types.ObjectId;

  createdBy: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  deletedBy?: Types.ObjectId;
  restoredBy?: Types.ObjectId;

  isActive: boolean;
  isUpdated: boolean;
  isDeleted: boolean;
  isRestored: boolean;

  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
  restoredAt?: Date;

  expiresAt?: Date;

  // Plugin instance methods
  softDelete: (deletedBy: string, options?: { session?: ClientSession }) => Promise<this>
  softRestore: (restoredBy: string, options?: { session?: ClientSession }) => Promise<this>

  // softDeleteMany: (filter: any, userId?: string) => Promise<any>;
	// restoreMany: (filter: any ) => Promise<any>;
}

export interface IBaseModel<T extends IBase = IBase> extends Model<T> {
  // Plugin static methods
  findDeleted?: (filter?: Record<string, any>) => Promise<T[]>;
  restoreMany?: (filter?: Record<string, any>) => Promise<any>;
}
