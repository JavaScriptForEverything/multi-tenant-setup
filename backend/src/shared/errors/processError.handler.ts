
/* app.ts: put it beginning of the app
// => Test synchronous error handler
throw 'Test synchronous error handler'
throw new Error('Test synchronous error handler') */
// export const exceptionErrorHandler = () => {
// 	process.on('uncaughtException', (err: unknown) => {

import { logger } from '@/infrastructure/logger'
import { IncomingMessage, Server, ServerResponse } from 'http'

// 		if(err instanceof Error) {
// 			console.log(`Blocking: Global Error Handler: ${err.message}`)
// 			process.exit(1)
// 			return
// 		}

// 		console.log(`Blocking: Error Handler: ${err}`)
// 		process.exit(1)

// 	})
// }

export const exceptionErrorHandler = () => {
	process.on('uncaughtException', (err: unknown) => {

		let errorMessage = 'Blocking: Global Error Handler: '
				errorMessage += err instanceof Error ? err.message : err

		// console.log(errorMessage)
		logger.error(errorMessage)
		// process.exit(1)

	})
}


/* server.ts: put it very end of the app
	=> Test Asynchronous Error handler 
	Promise.reject('Test Asynchronous Error handler')
	Promise.reject(new Error('Test Asynchronous Error handler')) */
export const promiseErrorHandler = (server: Server<typeof IncomingMessage, typeof ServerResponse>) => {
	process.on('unhandledRejection', (err: unknown) => {

		if(err instanceof Error) {
			// console.log(`Unblocking: Global Error Handler: ${err.message}`)
			logger.error(`Unblocking: Global Error Handler: ${err.message}`)
			// server.close( (_err) => process.exit(1))
			return
		}

		logger.error(`Unblocking: Global Error Handler: ${err}`)
		// console.log(`Unblocking: Global Error Handler: ${err}`)
		// server.close( (_err) => process.exit(1))
	})
}