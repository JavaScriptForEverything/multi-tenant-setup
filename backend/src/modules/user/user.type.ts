// types/user.base.type.ts
import { Model, Types } from 'mongoose'
import { IAddress, IImage, ILocation } from '@/shared/types/common.type'
import { IBase } from '@/shared/base/base.type'

import { EmploymentType, RoleName } from './user.constant'

// export interface PermissionModules {
// 	path: string;
// 	name: string;
// 	permissions: ('view' | 'add' | 'edit' | 'delete')[];
// }


export interface IBaseUser extends IBase {

  branches: Types.ObjectId[]  // Note: plural
  shops: Types.ObjectId[]
  teamId?: Types.ObjectId

  role?: Types.ObjectId | any
  roleName: RoleName

  customId: string
  username: string
  name: string
  email: string
  password: string
  confirmPassword?: string
  
  
  phone: string
  gender?: string
  dateOfBirth?: Date
  bloodGroup?: string
  nid?: string
  
  profilePicture?: IImage
  nidPicture?: IImage
  
  presentAddress?: IAddress
  permanentAddress?: IAddress
  
  skills?: string[]
  designation?: string
  employmentType?: EmploymentType
  joiningDate?: Date
  
  bankDetails?: {
    accountNumber: string
    bankName: string
    ifscCode: string
  }
  
  location?: ILocation
  
  
  isAlreadyHashed: boolean
  isVerified: boolean
  
  userActivationToken?: string
  emailActivationToken?: string
  passwordResetToken?: string
}




export interface IUserDocument extends IBaseUser {
  // id: string
  // _id: Types.ObjectId
  
  // createdAt: Date
  // updatedAt: Date
  
  // Methods
  getUserActivationToken(): Promise<string>
  getPasswordResetToken(): Promise<string>
  verifyEmailToken(): Promise<void>
  comparePassword(password: string): Promise<boolean>
}

export interface IUserModel extends Model<IUserDocument> {
  // Static methods if needed
}





/*


export interface ISubdomainUserDocument extends Document, IBaseUser {
  _id: Types.ObjectId
  branch: Types.ObjectId[]  // Note: singular (matching your schema)
  // customerId?: Types.ObjectId
  
  // Subdomain-specific fields
  weekdays?: string[]
  delivery?: {
    area: string
    orders: Types.ObjectId[]
  }
  
  createdAt: Date
  updatedAt: Date
  
  // Methods (same as main user)
  getUserActivationToken(): Promise<string>
  getPasswordResetToken(): Promise<string>
  verifyEmailToken(): Promise<void>
  comparePassword(password: string): Promise<boolean>
}

export interface ISubdomainUserModel extends Model<ISubdomainUserDocument> {
  // Static methods if needed
}

export type AnyUserDocument = IUserDocument | ISubdomainUserDocument

// Type guard to check which user type
export function isMainDomainUser(user: AnyUserDocument): user is IUserDocument {
  return 'branches' in user  // Main domain has 'branches' (plural)
}

export function isSubdomainUser(user: AnyUserDocument): user is ISubdomainUserDocument {
  return 'branch' in user  // Subdomain has 'branch' (singular)
}

*/















// import type { Document, Model, Schema, Types } from 'mongoose'
// import type { IAddress, IGender, IImage, ILocation, IRole } from '@/types/common.type'
// import { EmploymentType, RoleName } from '@/constants/user.constant'


// // Department Assignment Schema
// export interface IDemartment {
// 	departmentId: Types.ObjectId
// 	assignDate: Date
// 	note: string
// 	isActive: boolean
// }

// // export interface IEmploymentHistory {
// // 	from: EmploymentType | null;
// // 	to: EmploymentType;
// // 	changedAt: Date;
// // 	note?: string;
// // }

// export interface ISalaryHistory {
// 	from: number | null;
// 	to: number;
// 	changedAt: Date;
// 	note?: string;
// }

// export interface IDepartmentHistory {
// 	departmentId: Types.ObjectId;
// 	assignedAt: Date;
// 	removedAt?: Date;
// 	note?: string;
// 	status: boolean;
// }

// export interface IDesignationHistory {
// 	designationId: Types.ObjectId;
// 	assignedAt: Date;
// 	removedAt?: Date;
// 	note?: string;
// 	status: boolean;
// }

// export interface IRoleHistory {
// 	from: string | null;
// 	to: string;
// 	changedAt: Date;
// 	note?: string;
// }







// interface CommonFields {
// 	coverPhoto: IImage
// 	avatar: IImage

// 	name: string
// 	// slug: string 									// show user dynamically with slugify url instead of id

// 	username: string

// 	phone: string
// 	bio: string
// 	address: IAddress

// 	// isActive: boolean
// 	// isVerified: boolean
// 	// isVisible: boolean
// 	departments: Types.ObjectId

// 	salary: number
// 	totalHours: number
// 	weekdays?: string[]

// 	userId?: Types.ObjectId 
// 	reportingBoss: Types.ObjectId
// 	email: string;
// 	password: string;

// 	roleName: RoleName
// 	role: string;

// 	newPassword?: string;
// 	profilePicture: IImage
// 	nidPicture: IImage

// 	isActive: boolean;
// 	verified: boolean;
// 	isDeleted: boolean;

// 	expiresAt?: Date;

// 	shops: Types.ObjectId[] 
// 	branches: Types.ObjectId[]

// 	passwordResetToken: string;
// 	userActivationToken: string
// 	emailActivationToken: string,
// 	isAlreadyHashed: boolean

// 	designationId?: Schema.Types.ObjectId
// 	departmentId?: Schema.Types.ObjectId
// 	teamId?: Schema.Types.ObjectId
// 	gender: IGender
// 	attendanceId?: Schema.Types.ObjectId

// 	employmentType?: EmploymentType
// 	joiningDate?: Date
// 	dateOfBirth?: Date
// 	designation: string

// 	skills?: string[]

// 	presentAddress?: IAddress
// 	permanentAddress?: IAddress
// 	location: ILocation;

// 	nid?: string;
// 	customId?: string
// 	birthDate: Date;
// 	bloodGroup: String

// 	profileImage: IImage
// 	bankDetails?: {
// 		accountNumber: string;
// 		bankName: string;
// 		ifscCode: string;
// 	};


// 	delivery: {
// 		area: string;
// 		orders: Types.ObjectId[] 
// 	}

// 	//for employee journey map
// 	// employmentHistory?: IEmploymentHistory[];
// 	salaryHistory?: ISalaryHistory[];
// 	departmentHistory?: IDepartmentHistory[];
// 	designationHistory?: IDesignationHistory[];
// 	roleNameHistory?: IRoleHistory[];

// 	permissionModules: PermissionModules[]
// }


// export interface CreateUser extends CommonFields {
// 	clientId: String, 		// for social media login like: Google | Facebook | ...

// 	email: string
// 	password: string
// 	confirmPassword?: string
// }

// export interface IUserDocument extends Document, CommonFields {
// 	_id: Types.ObjectId
// 	updatedAt: Date 			// required to update this

// 	email: string
// 	password: string
// 	confirmPassword?: string

// 	// otpCode?: string
// 	passwordResetToken: string
// 	emailResetToken: string 
// 	emailResetTokenExpires: Date 

// 	// user.methods types defined in document, not model
// 	getPasswordResetToken: () => Promise<string>
// 	comparePassword: (password: string) => Promise<boolean>

// 	// likes: Types.ObjectId[] 				// wishlist
// 	// carts: Types.ObjectId[] 				// cart items
// 	// orders: Types.ObjectId[]

// 	// otherPermissions : OtherPermissions
// }

// export interface IUpdateUser extends CommonFields {}
// export interface IUserModel extends Model<IUserDocument> {
// 	createEmailResetToken: () => Promise<string>
// 	handleEmailUpdate: (resetToken: string, email: string) => Promise<boolean>
// }



// export interface IUpdateOTP {
// 	otpCode?: number
// }