import { EmploymentType, RoleName } from '@/modules/user/user.constant'

export interface AppSessionData {
  accessToken: string
  refreshToken: string
  userId: string

  user?: {
    id: string
    roleName: RoleName,
    role?: any
  }
}
