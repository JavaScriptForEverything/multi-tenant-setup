// src/shared/middlewares/auth.middleware.ts
import { config } from "@/config";
import * as tokenService from '@/modules/auth/auth.service'
// import { appError, catchAsync } from '@/shared/errors'
// import { getDatabaseConnection } from '@/infrastructure/database/database'
import { appError, catchAsync } from '@/shared/errors'
import { getDatabaseConnection } from '@/infrastructure/database/database'
import { getUserModel } from '@/modules/user/user.model'
import { extractModuleSlug, methodToAction } from './auth.utils'
import { getRoleModel } from '@/modules/role/role.model'
import { getModuleGroupModel } from '@/modules/moduleGroup/moduleGroup.model'
import { getModuleModel } from '@/modules/module/module.model'


export const addUserId = catchAsync( async (req, res, next) => {
	const userId = req.session?.userId
	if(!userId) return next(appError('you are not authenticated user', 401, 'AuthError'))

	req.params.userId = userId

	next()
})

export const protect = catchAsync(async (req, res, next) => {
	const userId = await tokenService.getUserIdFromAuthToken(req)

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)	

	const user = await UserModel.findById(userId) 
	if(!user) return next( appError("you are not authorized user", 404) )

	// if(!user && req.subdomain) {
	// 	const subDomainConnection = await getDatabaseConnection(req)
	// 	const CustomerModel = getCustomerModel(subDomainConnection);

	// 	const customer = await CustomerModel.findById(userId)
	// 	if(!customer) return next( appError("you are not authorized customer", 404) )

	// } else {
	// 	if(!user) return next( appError("you are not authorized user", 404) )
	// }




	// // must exists before populate, even in hook
  // getRoleModel(databaseConnection)
  // getModuleGroupModel(databaseConnection)
  // getModuleModel(databaseConnection)

	// await user.populate('role')

	// console.log({ role: user.role })
	// req.userId = userId

	req.session = {
		...req.session,
		user: {
			id: user?.id,
			roleName: user?.roleName,
			// role: user?.role,
		}
	}
	next()
})



export const authorize = catchAsync(async (req, res, next) => {

  const userId = req.session?.userId
  if(!userId) return next(appError("you are not authenticated, first protect", 401))

  const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)

	// Required To populate Role, and Role has this 3 dependencies as reference
  getRoleModel(databaseConnection)
  getModuleGroupModel(databaseConnection)
  getModuleModel(databaseConnection)

	const user = await UserModel.findById(userId)
  if(!user) return next(appError("user not found", 401))

	await user.populate('role') 			// make sure role is populated

  const userModules = user.role.modules.map((m: any) => m.module.page)

  const slug = extractModuleSlug(req.originalUrl, userModules)
  if(!slug) return next(appError(`Permission denied on ${req.originalUrl}`, 403))

  const action = methodToAction(req.method)
  if(!action) return next(appError(`Permission denied on ${req.method}`, 405))


	const allowed = user.role?.modules?.some( (m: any) => {
		const page = m.module.page.replace('/', '')

		return page === slug && m.module.actions.includes(action)
	})
  if(!allowed) return next(appError(`Permission denied on '${slug}' for '${action}'`, 403))

  next()
})


// // Before accessing module.page, check if module exists
// export const checkModulePermission = catchAsync(async (req, res, next) => {
//   const { moduleId } = req.params;
  
//   const databaseConnection = await getDatabaseConnection(req);
//   const ModuleModel = getModuleModel(databaseConnection);
  
//   // Find the module first
//   const module = await ModuleModel.findById(moduleId);
//   if (!module) {
//     return next(appError('Module not found', 404));
//   }
  
//   // Now you can safely access module.page
//   const page = module.page;
  
//   // ... rest of your permission logic
  
//   req.module = module; // Attach to request if needed
//   next();
// });