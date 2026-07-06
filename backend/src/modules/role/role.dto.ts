// src/modules/role/role.dto.ts
import { filterObjectByArray } from '@/shared/utils'
import { 
  IRoleCreate, 
  IRoleUpdate,
  IRoleModuleAdd,
  IRoleModuleRemove,
  IRoleModuleToggle,
  IRoleModulesSet,
  IRoleDelete,
  IRoleRestore 
} from './role.validator'


// POST /api/roles
export const filterCreateBody = (body: IRoleCreate) => {
  const allowedFields = [
    'name',
    'description',
    'reason',
    'details',
  ];
  
  return filterObjectByArray(body, allowedFields);
};

// PATCH /api/roles/:roleId
export const filterUpdateBody = (body: IRoleUpdate) => {
  const allowedFields = [
    'name',
    'description',
    'reason',
    'details',
  ];
  
  return filterObjectByArray(body, allowedFields);
};

// Module operations
export const filterModuleAddBody = (body: IRoleModuleAdd) => {
  const allowedFields = ['moduleId', 'reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};

export const filterModuleRemoveBody = (body: IRoleModuleRemove) => {
  const allowedFields = ['moduleId', 'reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};

export const filterModuleToggleBody = (body: IRoleModuleToggle) => {
  const allowedFields = ['moduleId', 'reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};

export const filterModulesSetBody = (body: IRoleModulesSet) => {
  const allowedFields = ['moduleIds', 'reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};

// Delete/Restore
export const filterDeleteBody = (body: IRoleDelete) => {
  const allowedFields = ['reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};

export const filterRestoreBody = (body: IRoleRestore) => {
  const allowedFields = ['reason', 'details'];
  return filterObjectByArray(body, allowedFields);
};