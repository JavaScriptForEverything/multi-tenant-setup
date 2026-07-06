// src/modules/module/module.dto.ts
import { filterObjectByArray } from '@/shared/utils'
import { IModuleCreate, IModuleUpdate } from './module.validator'

// POST 	/api/modules
export const filterCreateBody = (body: IModuleCreate) => {
  const allowedFields = [
    'belongsTo',
    'price',
    'title',
    'page',
    'tab',
    'actions',
  ]

  return filterObjectByArray(body, allowedFields)
}

// PATCH 	/api/modules
export const filterUpdateBody = (body: IModuleUpdate) => {
  const allowedFields = [
    'price',
    'title',
    'page',
    'tab',
    'actions',
    'reason',
    'details'
  ]

  return filterObjectByArray(body, allowedFields)
}