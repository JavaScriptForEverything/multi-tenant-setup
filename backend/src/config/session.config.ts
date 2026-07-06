import { config } from '@/config'

export const cookieSessionOption = {
	name: 'session',
	keys: [ config.sessionSecret! ], 

	httpOnly: true,
	signed: false, 																							// no need to encrypt, jwt is already encrypted

	secure: config.nodeEnv === 'production', 					
  sameSite: config.nodeEnv === 'production' ? 'none' as const : 'lax' as const, 	
  domain: config.nodeEnv === 'production' ? '.mydomain.com' : undefined, // 👈 important
	maxAge: 365 * 24 * 60 * 60 * 1000, 
}

