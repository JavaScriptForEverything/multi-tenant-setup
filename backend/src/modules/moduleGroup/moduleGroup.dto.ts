// src/modules/moduleGroup/moduleGroup.dto.ts
import { filterObjectByArray } from '@/shared/utils'
import { IModuleGroupCreate, IModuleGroupUpdate } from './moduleGroup.validator'



// POST 	/api/module-groups
export const filterCreateBody = (body: IModuleGroupCreate) => {
	const allowedFields = [
		'sl',
		'name',
		'title',
	]

	return filterObjectByArray(body, allowedFields)
}

// PATCH 	/api/module-groups
export const filterUpdateBody = (body: IModuleGroupUpdate) => {
	const allowedFields = [
		'title',
		'reason',
		'details'
	]

	return filterObjectByArray(body, allowedFields)
}

// // brand => brand._doc
// export const filterBlogDocument = (body: BlogDocument) => {
// 	const allowedFields = [
// 		...commonFields,

// 		'category',
// 		'author',

// 		'id',
// 		'_id',
// 		'createdAt',
// 		'updatedAt',
// 	]
// 	return filterObjectByArray(body, allowedFields)
// }


// // PATCH 	/api/blogs/:blogId
// export const filterBodyForUpdateBlog = (body: UpdateBlog) => {

// 	const allowedFields = [
// 		...commonFields
// 	]
// 	return filterObjectByArray(body, allowedFields)
// }


