// src/routes/index.ts
import { Router } from 'express'

import { moduleGroupRouter } from '@/modules/moduleGroup' 
import { moduleRouter } from '@/modules/module' 
import { roleRouter } from '@/modules/role' 
import { authRouter } from '@/modules/auth' 
import { userRouter } from '@/modules/user' 
import { auditRouter } from '@/modules/audit' 
import { packageRouter } from '@/modules/package' 
import { customerRouter } from '@/modules/customer' 

import { registerAllModelsMiddleware, subdomainMiddleware } from '@/shared/middlewares'

import { router as fileRouter } from './file.route' 

// => / 	(root)
export const router = Router()

router.use(registerAllModelsMiddleware)

router.use('/upload', fileRouter)
router.use('/api/audits', auditRouter)
router.use('/api/module-groups', moduleGroupRouter) 				// => Done
router.use('/api/modules', moduleRouter) 			// after module-groups => Done
router.use('/api/roles', roleRouter) 					// after modules
router.use('/api/auth', authRouter) 					// after roles
router.use('/api/users', userRouter) 					// after roles

router.use('/api/packages', packageRouter) 							//  
// router.use('/api/branches', packageRouter) 							//  
// router.use('/api/shops', packageRouter) 							//  
// router.use('/api/payments', packageRouter) 							//  
// router.use('/api/plans', packageRouter) 							//  


router.use(subdomainMiddleware)
router.use('/api/customers', customerRouter) 	// after shops


