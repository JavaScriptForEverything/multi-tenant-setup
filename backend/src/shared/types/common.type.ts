import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { Gender, Roles } from '@/constants'
import { Document, Types } from 'mongoose'


// export type AsyncRequestHandler = ( req: Request, res: Response, next: NextFunction) => Promise<void>
export type AsyncRequestHandler< Params = any, ResBody = any, ReqBody = any, ReqQuery = any > = (
  req: Request<Params, ResBody, ReqBody, ReqQuery>,
  res: Response<ResBody>,
  next: NextFunction
) => Promise<any>;





export type CheckAdmin = (role: typeof Roles) => RequestHandler
export type RestrictTo = (...roles: string[]) => RequestHandler


export type ErrorStatus = 'error' | 'failed' | 'AuthError' | 'PermissionDenied' | 'DB_Error'
export interface MyError<Status extends string = ErrorStatus> extends Error {
  message: string
  statusCode: number
  status: Status
}

export type ResponseStatus = 'success' | 'failed' | 'error'
// export interface IApiResponse<Data = any> {
// 	status: ResponseStatus
// 	message?: string, 		// if status === 'success' then message is success message, else error message
// 	data?: Data,

// 	count?: number
// 	total?: number
// 	limit?: number
// }

export interface IApiResponse<Data = any> {
	status: ResponseStatus
	message?: string, 		// if status === 'success' then message is success message, else error message
	data?: Data,

	count?: number
	total?: number
	limit?: number
}

export interface IImage {
  public_id: string;
  secure_url: string;
}
export interface IFileUploadReturn {
	error: string
	image: IImage | null
}

// export type Role = 'vendor' | 'user' | 'admin' 
export type IRole = (typeof Roles)[keyof typeof Roles] 						// => type Role = "vendor" | "user" | "admin"
// const roles = Object.values(Roles) 														// => [ 'vendor', 'user', 'admin' ]

export type IGender = (typeof Gender)[keyof typeof Gender]



// export interface IBase extends Document{

//   createdBy: Types.ObjectId 
//   updatedBy: Types.ObjectId 
//   deletedBy: Types.ObjectId 

// 	isActive: boolean
// 	isUpdated: boolean
// 	isDeleted: boolean

// 	deletedAt: Date
// }


export type IAddress = {
	street: string
	city: string
	zipCode: string
	country: string
}

export type ICoordinates = [number, number]; // [lng, lat]
export type ILocation = {
	type: "Point";
	coordinates: ICoordinates;   // tuple
	radius: number
	address: string
};