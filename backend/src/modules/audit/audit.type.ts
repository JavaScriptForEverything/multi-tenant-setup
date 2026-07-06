// src/types/audit.type.ts
import type { ClientSession, Model, Types } from "mongoose";
import type { IBase } from '@/shared/base/base.type'

export type IEntry = | "user" | "module" | "module-group" 

export enum AuditAction {
	CREATE = "create",
	READ = "read",
	UPDATE = "update",
	DELETE = "delete",
	RESTORE = "restore",
} 

export interface IAuditDocument extends IBase {

	performedBy: Types.ObjectId,
	belongsTo: Types.ObjectId,
	entity: IEntry
	action: AuditAction
	ipAddress: string

	reason?: string
	details?: string
	date?: Date

}

export interface IAuditModel extends Model<IAuditDocument> {
	// createAudit(payload: ICreateAudit, options?: { session?: ClientSession }): Promise<IAuditDocument>
}







