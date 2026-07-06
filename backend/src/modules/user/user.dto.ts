// src/modules/user/user.dto.ts
import { filterObjectByArray } from '@/shared/utils'
import { 
  IUserCreate, 
  IUserUpdate,
  IUserUpdateMe,
  IUserDelete,
  IUserRestore 
} from './user.validator'


// Create (admin only)
export const filterCreateBody = (body: IUserCreate) => {
  const allowedFields = [
    'customId',
    'username',
    'name',
    'email',
    'password',
    'confirmPassword',
    'phone',
    'role',
    'roleName',
    'shops',
    'branches',
    'gender',
    'dateOfBirth',
    'designation',
    'joiningDate',
    'isVerified',
    'reason',
    'details',
  ];
  
  return filterObjectByArray(body, allowedFields);
};

// Admin update
export const filterUpdateBody = (body: IUserUpdate) => {
  const allowedFields = [
    'name',
    'email',
    'phone',
    'role',
    'roleName',
    'shops',
    'branches',
    'profilePicture',
    'nid',
    'nidPicture',
    'bloodGroup',
    'gender',
    'dateOfBirth',
    'presentAddress',
    'permanentAddress',
    'employmentType',
    'designation',
    'joiningDate',
    'bankDetails',
    'location',
    'skills',
    'isVerified',
    'reason',
    'details',
  ];
  
  return filterObjectByArray(body, allowedFields);
};

// Self update
export const filterUpdateMeBody = (body: IUserUpdateMe) => {
  const allowedFields = [
    'name',
    'email',
    'phone',
    'profilePicture',
    'gender',
    'dateOfBirth',
    'presentAddress',
    'permanentAddress',
    'bankDetails',
    'location',
    'skills',
    'reason',
    'details',
  ];
  
  return filterObjectByArray(body, allowedFields);
};

// Delete
export const filterDeleteBody = (body: IUserDelete) => {
  const allowedFields = ['reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};

// Restore
export const filterRestoreBody = (body: IUserRestore) => {
  const allowedFields = ['reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};