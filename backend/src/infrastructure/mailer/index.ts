import 'dotenv/config'
import { createTransport } from 'nodemailer'
import { config } from "@/config";

/*
	try {
		await sendMail({
			from: 'dev6.ngenit@gmail.com',
			to: 'your_target_user@gmail.com',
			subject: 'Testing | sending OTP via email',
			text: `otp: ${otp}`
		})

	} catch (err) {
		...
	}
*/

interface MailOptions {
	from?: string
  to: string;
  subject: string;
  text?: string;
  html?: string;
}

export const sendMail = async ({
	from = config.smtp.user!,  												// from the application
	to='',  																					// to sender email
	subject='(only valid for 10 minutes)',  					//
	text,
	html,
}: MailOptions) => {


	const transporter = createTransport({
		host: config.smtp.host,
		// port: 587,
		// secure: false, 																// true => 465, 	false => 587
		port: Number(config.smtp.port),
		secure: Number(config.smtp.port) ===  465,
		auth: {
			user: config.smtp.user,
			pass: config.smtp.pass,
		},
	})

	await transporter.sendMail({
		from, 
		to, 
		subject, 
		// text
		...(text ? { text } : {}),
		...(html ? { html } : {}),
	})
}
