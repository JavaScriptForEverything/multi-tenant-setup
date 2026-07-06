import type { CookieSessionInterface, CookieSessionObject } from 'cookie-session'
import { AppSessionData } from '@/modules/auth/auth.type'

declare global {
	namespace Express {

		interface Request {
			subdomain?: string
			// session: CookieSessionInterface & CookieSessionObject
			session: Partial<AppSessionData> | null
		}
	}
}


