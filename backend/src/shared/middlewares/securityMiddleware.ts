import "dotenv/config";
import { Application } from 'express'
import { appError } from '@/shared/errors'

const { FRONTEND_TOKEN='', NODE_ENV='' } = process.env;


export const securityMiddleware = ( app: Application ) => {

	app.use((req, res, next) => {
		const userAgent = req.get("User-Agent") || "";
		const blockedClients = /PostmanRuntime|curl|insomnia|httpie|HTTPie|Wget|Paw|Bruno/i;

		if(NODE_ENV !== 'development') {
			if (blockedClients.test(userAgent)) return next( appError("Forbidden: You are not permitted to access this API", 403, 'PermissionDenied'));
		}
		
		next();
	});



	app.use((req, res, next) => {
		const { path } = req;

		if (path.startsWith('/upload/')) {
			console.log("Skipping security check for upload route:", path);
			return next();
		}

		if (
			path.includes('/api/payments/success') ||
			path.includes('/api/payments/fail') ||
			path.includes('/api/payments/cancel') ||
			path.includes('/api/payments/ipn')
		) {
			console.log("Skipping security check for SSLCommerz route:", path);
			return next();
		}


    // Skip security check for email verification routes from email services
    if (path.startsWith('/api/auth/verify-email/')) {
			const referer = req.get('referer') || '';
			const userAgent = req.get('user-agent') || '';
			
			const trustedEmailDomains = [
				'gmail.com',
				'google.com',
				'yahoo.com',
				'ymail.com',
				'rocketmail.com',
				'hotmail.com',
				'live.com',
				'msn.com',
				'mail.hostinger.com',
				'hostinger.com',
				'aol.com',
				'protonmail.com',
				'proton.me',
				'zoho.com',
				'icloud.com',
				'me.com',
				'mac.com',
				'gmx.com',
				'yandex.com',
				'mail.com',

				'outlook.com',
			];

			// Check if request comes from a trusted email service
			const isFromEmailService = trustedEmailDomains.some(domain => 
					referer.includes(domain) || 
					userAgent.toLowerCase().includes(domain.replace('.com', ''))
			);

			if (isFromEmailService) {
					console.log("Skipping security check for email verification from trusted service:", path);
					return next();
			}
		}



		const frontendToken = req.get('x-frontend-token');
		const hasFrontendToken = frontendToken === FRONTEND_TOKEN;
		if (hasFrontendToken) return next();

		return next(appError('Forbidden: unauthorized API access', 403, 'PermissionDenied'));
	});

}



