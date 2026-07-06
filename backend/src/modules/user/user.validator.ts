// src/modules/user/user.validator.ts
import { z } from "zod";
import { auditFieldsShape, objectId, zodBase } from '@/shared/validators/base.validator'

import { Gender, RoleName, EmploymentType } from './user.constant'


export const user = zodBase.extend({
  // Reference fields
  role: objectId,
  shops: z.array(objectId).optional(),
  branches: z.array(objectId).optional(),
  
  // Basic info
  customId: z.string()
    .min(3, "Custom ID must be at least 3 characters")
    .max(50, "Custom ID must not exceed 50 characters")
    .trim(),
  
  username: z.string()
    .min(3, "Username must be at least 3 characters")
    .max(50, "Username must not exceed 50 characters")
    .regex(/^[a-z0-9_.]+$/, "Username can only contain lowercase letters, numbers, dots, and underscores")
    .transform(val => val.toLowerCase()),
  
  name: z.string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters")
    .trim(),
  
  email: z.string()
    .email("Please provide a valid email address")
    .transform(val => val.toLowerCase()),
  
  password: z.string()
    .min(6, "Password must be at least 6 characters"),
  
  confirmPassword: z.string()
    .min(6, "Confirm password must be at least 6 characters"),
  
  phone: z.string()
    .min(10, "Phone number must be at least 10 characters")
    .max(20, "Phone number must not exceed 20 characters")
    .trim(),
  
  roleName: z.nativeEnum(RoleName).default(RoleName.SHOP_OWNER),
  
  // Profile details
  profilePicture: z.object({
    url: z.string().url().optional(),
    publicId: z.string().optional(),
  }).optional(),
  
  nidPicture: z.object({
    url: z.string().url().optional(),
    publicId: z.string().optional(),
  }).optional(),
  
  nid: z.string()
    .min(5, "NID must be at least 5 characters")
    .max(50, "NID must not exceed 50 characters")
    .trim()
    .optional(),
  
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
  
  gender: z.nativeEnum(Gender).optional(),
  
  dateOfBirth: z.coerce.date().optional(),
  
  // Address
  presentAddress: z.object({
    street: z.string().max(200, "Street must not exceed 200 characters").trim().optional(),
    city: z.string().max(100, "City must not exceed 100 characters").trim().optional(),
    zipCode: z.string().max(20, "Zip code must not exceed 20 characters").trim().optional(),
    country: z.string().max(100, "Country must not exceed 100 characters").trim().optional(),
  }).optional(),
  
  permanentAddress: z.object({
    street: z.string().max(200, "Street must not exceed 200 characters").trim().optional(),
    city: z.string().max(100, "City must not exceed 100 characters").trim().optional(),
    zipCode: z.string().max(20, "Zip code must not exceed 20 characters").trim().optional(),
    country: z.string().max(100, "Country must not exceed 100 characters").trim().optional(),
  }).optional(),
  
  // Employment
  employmentType: z.nativeEnum(EmploymentType).default(EmploymentType.FULL_TIME),
  designation: z.string()
    .min(2, "Designation must be at least 2 characters")
    .max(50, "Designation must not exceed 50 characters")
    .trim()
    .optional(),
  
  joiningDate: z.coerce.date().optional(),
  
  // Bank details
  bankDetails: z.object({
    accountNumber: z.string().max(50, "Account number must not exceed 50 characters").trim().optional(),
    bankName: z.string().max(100, "Bank name must not exceed 100 characters").trim().optional(),
    ifscCode: z.string().max(20, "IFSC code must not exceed 20 characters").trim().toUpperCase().optional(),
  }).optional(),
  
  // Location
  location: z.object({
    type: z.literal("Point").default("Point"),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).optional(),
    radius: z.number().min(0).max(10000).default(0).optional(),
    address: z.string().max(500, "Address must not exceed 500 characters").trim().optional(),
  }).optional(),
  
  // Skills
  skills: z.array(z.string()
    .min(2, "Skill must be at least 2 characters")
    .max(50, "Skill must not exceed 50 characters")
    .transform(val => val.toLowerCase())
  ).optional(),
  
  // Verification
  isVerified: z.boolean().default(false),
  
  ...auditFieldsShape,
})
.refine(data => !data.password || data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// Create validation (admin only - different from auth/register)
export const userCreate = user.pick({
  customId: true,
  username: true,
  name: true,
  email: true,
  password: true,
  confirmPassword: true,
  phone: true,
  role: true,
  roleName: true,
  shops: true,
  branches: true,
  gender: true,
  dateOfBirth: true,
  designation: true,
  joiningDate: true,
  isVerified: true,
  reason: true,
  details: true,
});

// Update validation (admin)
export const userUpdate = user.pick({
  name: true,
  email: true,
  phone: true,
  role: true,
  roleName: true,
  shops: true,
  branches: true,
  profilePicture: true,
  nid: true,
  nidPicture: true,
  bloodGroup: true,
  gender: true,
  dateOfBirth: true,
  presentAddress: true,
  permanentAddress: true,
  employmentType: true,
  designation: true,
  joiningDate: true,
  bankDetails: true,
  location: true,
  skills: true,
  isVerified: true,
  reason: true,
  details: true,
}).partial()
.refine(
  (data) => Object.keys(data).length > 0, 
  "At least one field must be provided for update"
);

// Self update validation (no role changes)
export const userUpdateMe = user.pick({
  name: true,
  email: true,
  phone: true,
  profilePicture: true,
  gender: true,
  dateOfBirth: true,
  presentAddress: true,
  permanentAddress: true,
  bankDetails: true,
  location: true,
  skills: true,
  reason: true,
  details: true,
}).partial();

// Delete/Restore
export const userDelete = z.object(auditFieldsShape);
export const userRestore = z.object(auditFieldsShape);

// Bulk operations
export const userBulkCreate = z.array(userCreate);
export const userBulkUpdate = z.array(z.object({
  id: objectId,
  data: userUpdate,
}));
export const userBulkDelete = z.array(z.object({
  id: objectId,
  data: userDelete,
}));
export const userBulkRestore = z.array(z.object({
  id: objectId,
  data: userRestore,
}));

// Types
export type IUserCreate = z.infer<typeof userCreate>;
export type IUserUpdate = z.infer<typeof userUpdate>;
export type IUserUpdateMe = z.infer<typeof userUpdateMe>;
export type IUserDelete = z.infer<typeof userDelete>;
export type IUserRestore = z.infer<typeof userRestore>;

export type IUserBulkCreate = z.infer<typeof userBulkCreate>;
export type IUserBulkUpdate = z.infer<typeof userBulkUpdate>;
export type IUserBulkDelete = z.infer<typeof userBulkDelete>;
export type IUserBulkRestore = z.infer<typeof userBulkRestore>;


// // src/validators/user.validator.ts
// import { z } from "zod";
// import { auditFieldsShape, objectId, zodBase } from '@/shared/validators/base.validator'
// import { RoleName, EmploymentType } from '@/constants/user.constant'
// import { Gender } from '@/constants'

// export const user = zodBase.extend({
// 	branches: z.array(objectId),
// 	shops: z.array(objectId),
// 	teamId: objectId.optional(),
// 	role: objectId,
// 	roleName: z.nativeEnum(RoleName),
// 	customId: z.string().min(3).max(50),
// 	username: z.string().min(3).max(50),
// 	name: z.string().min(2).max(100),
// 	email: z.string().email(),
// 	password: z.string().min(6),
// 	confirmPassword: z.string().optional(),
// 	phone: z.string().min(10).max(20),
// 	gender: z.nativeEnum(Gender).optional(),
// 	dateOfBirth: z.date().optional(),
// 	bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']).optional(),
// 	nid: z.string().min(5).max(50).optional(),
// 	skills: z.array(z.string().min(2).max(50)).optional(),
// 	designation: z.string().min(2).max(50).optional(),
// 	employmentType: z.nativeEnum(EmploymentType).optional(),
// 	joiningDate: z.date().optional(),
// 	bankDetails: z.object({
// 		accountNumber: z.string().max(50),
// 		bankName: z.string().max(100),
// 		ifscCode: z.string().max(20)
// 	}).optional(),
// 	location: z.object({
// 		type: z.literal("Point"),
// 		coordinates: z.array(z.number()).length(2),
// 		radius: z.number().min(0).max(10000).optional()
// 	}).optional(),
// 	isAlreadyHashed: z.boolean().default(false),
// 	isVerified: z.boolean().default(false)
// })

// export const userCreate = user.pick({
// 	branches: true,
// 	shops: true,
// 	teamId: true,
// 	role: true,
// 	roleName: true,
// 	username: true,
// 	name: true,
// 	email: true,
// 	password: true,
// 	confirmPassword: true,
// 	phone: true,
// 	gender: true,
// 	dateOfBirth: true,
// 	bloodGroup: true,
// 	nid: true,
// 	skills: true,
// 	designation: true,
// 	employmentType: true,
// 	joiningDate: true,
// 	bankDetails: true,
// 	location: true
// })

// export const userUpdate = user.pick({
// 	branches: true,
// 	shops: true,
// 	teamId: true,
// 	role: true,
// 	roleName: true,
// 	username: true,
// 	name: true,
// 	email: true,
// 	phone: true,
// 	gender: true,
// 	dateOfBirth: true,
// 	bloodGroup: true,
// 	nid: true,
// 	skills: true,
// 	designation: true,
// 	employmentType: true,
// 	joiningDate: true,
// 	bankDetails: true,
// 	location: true
// })
// .partial()
// // .merge(
// // 	metadata.pick({
// // 		reason: true,
// // 		details: true,
// // 	})
// // )

// export const userDelete = z.object(auditFieldsShape)
// export const userRestore = z.object(auditFieldsShape)

// export const userBulkCreate = z.array(userCreate)
// export const userBulkUpdate = z.array(z.object({
// 	id: z.string(),
// 	data: userUpdate,
// }))
// export const userBulkDelete = userBulkUpdate
// export const userBulkRestore = userBulkUpdate

// export type IUserCreate = z.infer<typeof userCreate>
// export type IUserUpdate = z.infer<typeof userUpdate>
// export type IUserDelete = z.infer<typeof userDelete>
// export type IUserRestore = z.infer<typeof userRestore>
// export type IUserBulkCreate = z.infer<typeof userBulkCreate>
// export type IUserBulkUpdate = z.infer<typeof userBulkUpdate>
// export type IUserBulkDelete = z.infer<typeof userBulkDelete>
// export type IUserBulkRestore = z.infer<typeof userBulkRestore>