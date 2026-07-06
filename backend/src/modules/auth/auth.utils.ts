// auth.utils.ts

import { IUserDocument } from '@/modules/user/user.type'


export const methodToAction = (method: string) => {
  switch (method.toUpperCase()) {
    case 'GET': return 'read'
    case 'POST': return 'create'
    case 'PUT': case 'PATCH': return 'update'
    case 'DELETE': return 'delete'

    default: return null
  }
}



// export const extractModuleSlug = (path: string) => {

//   const cleanPath = path.split('?')[0] 									// Remove query params
//   const parts = cleanPath.split('/').filter(Boolean) 		// path to array: ['api', 'users', '6937']

//   if (parts[0] !== 'api') return null 									// Expect: api/<module>/....
//   return parts[1] || null   														// → "users", "reviews", "products"
// }

export const extractModuleSlug = (path: string, modules: string[]) => {
  const cleanPath = path.split('?')[0]              // remove query params
  const parts = cleanPath.split('/').filter(Boolean) // split path

  // skip "api", start from parts[1]
  for (let i = 1; i < parts.length; i++) {
    // find first part that matches a module page (without leading slash)
    if (modules.some(p => p.replace('/', '') === parts[i])) {
      return parts[i]
    }
  }

  return null
}


export const hasPermission = ( user: IUserDocument, slug: string, action: string): boolean => {
  if (!user?.role?.modules) return false

  return user.role.modules.some( (m: any) => {
    const page = m.module.page.replace('/', '')
    return page === slug && m.module.actions.includes(action)
  })
}
