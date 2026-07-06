import path from 'node:path'
import { createLogger, format, transports } from "winston"

const logFile = path.join(process.cwd(), 'logs', 'app.log')

export const logger = createLogger({
  level: 'debug', 													// debug => 5
  // format: format.json(),
  format: format.combine(
		// format.timestamp(),
		format.colorize(),
		format.simple()
	),
  transports: [
		new transports.Console(),
		// new transports.File({ filename: logFile })
	],
})




