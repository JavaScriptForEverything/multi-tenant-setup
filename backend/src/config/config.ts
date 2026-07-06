// src/config/index.ts

const {
	APP_NAME,
	APP_VERSION,

  PORT,
  NODE_ENV,
  DATABASE_URL_DEVELOPMENT,
  DATABASE_URL_PRODUCTION,

	SESSION_SECRET,
	TOKEN_EXPIRE_IN,
	BCRYPT_SALT,

	JWT_ACCESS_SECRET,
	JWT_ACCESS_EXPIRE_IN,
	JWT_REFRESH_SECRET,
	JWT_REFRESH_EXPIRE_IN,
  BASE_URL,
  // BASE_URL_PRODUCTION,
  FRONTEND_URL,
  // FRONTEND_URL_PRODUCTION,


	SMTP_HOST,
	SMTP_PORT,
	SMTP_USER,
	SMTP_PASS,

} = process.env;


const DEFAULT_BATCH_SIZE = 1000 		// tune: 500-2000 depending on doc size & memory


export const config = {

	defaultBatchSize: DEFAULT_BATCH_SIZE,

	// ---
  app: {
    name: APP_NAME || 'Multi-Tenant ERP',
    version: APP_VERSION || '1.0.0',
  },
	port: PORT,
	nodeEnv: NODE_ENV,
	database: {
		name: 'multi-tenant',
		uri: NODE_ENV === "production" ? DATABASE_URL_PRODUCTION! : DATABASE_URL_DEVELOPMENT!,

	},
	sessionSecret: SESSION_SECRET,
  tokenExpireIn: TOKEN_EXPIRE_IN,

	bcryptSalt: BCRYPT_SALT,
  frontendUrl: FRONTEND_URL,
  baseUrl: BASE_URL,


	jwt: {
		access: {
			secret: JWT_ACCESS_SECRET,
			expireIn: JWT_ACCESS_EXPIRE_IN,
		},
		refresh: {
			secret: JWT_REFRESH_SECRET,
			expireIn: JWT_REFRESH_EXPIRE_IN,
		},
	},

	smtp: {
		host: SMTP_HOST,
		port: SMTP_PORT,
		user: SMTP_USER,
		pass: SMTP_PASS,
	}
}








// const dbUri =
//   NODE_ENV === "production"
//     ? DATABASE_URL_PRODUCTION
//     : DATABASE_URL_DEVELOPMENT;

// const backendOrigin =
//   NODE_ENV === "production" ? BASE_URL_PRODUCTION : BASE_URL;
// const frontendOrigin =
//   NODE_ENV === "production" ? FRONTEND_URL_PRODUCTION : FRONTEND_URL;

// export default {
//   database_url: dbUri,
//   baseUrl: backendOrigin,
//   frontendUrl: frontendOrigin,

//   node_env: process.env.NODE_ENV,
//   port: process.env.PORT,

//   jwt_access_secret: process.env.JWT_ACCESS_SECRET,
//   jwt_access_expire_in: process.env.JWT_ACCESS_EXPIRE_IN,
//   jwt_refresh_secret: process.env.JWT_REFRESH_SECRET,
//   jwt_refresh_expire_in: process.env.JWT_REFRESH_EXPIRE_IN,

//   reset_ui_link: process.env.RESET_UI_LINK,
//   bcrypt_salt_rounds: process.env.BCRYPT_SALT_ROUNDS,

//   // SSLCommerz
//   store_id: process.env.STORE_ID,
//   store_passwd: process.env.STORE_PASSWD,

// 	sslCommerzStoreId: process.env.SSL_COMMERZ_STORE_ID,
// 	sslCommerzPasswd: process.env.SSL_COMMERZ_STORE_PASSWD,
// 	sslCommerzIsLive: process.env.SSL_COMMERZ_IS_LIVE === 'true',

//   cloudName: process.env.CLOUD_NAME,
//   apiKey: process.env.API_KEY,
//   apiSecret: process.env.API_SECRET,
//   apiEnvironmentVariable: process.env.API_ENV,
//   // jwtResetPasswordKey:process.env.JWT_RESET_PASSWORD_KEY,
//   jwtResetPasswordKey: process.env.JWT_ACTIVATION_KEY,
//   jwtActivationKey: process.env.JWT_ACTIVATION_KEY,

//   smtpHost: process.env.SMTP_HOST,
//   smtpPort: process.env.SMTP_PORT,
//   smtpUser: process.env.SMTP_USER,
//   smtpPass: process.env.SMTP_PASS,


//   // HRM env
//   serverPort: process.env.SERVER_PORT || 4002,
//   jwtAccessKey: process.env.JWT_ACCESS_KEY,
//   jwtRefreshKey: process.env.JWT_REFRESH_KEY,
//   smtpUserName: process.env.SMTP_USERNAME,
//   smtpPassword: process.env.SMTP_PASSWORD,
//   privateKey: process.env.VAPID_PRIVATE_KEY,
//   publicKey: process.env.VAPID_PUBLIC_KEY,
//   clientUrl: process.env.CLIENT_URL,

//   // TWILIO
//   twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
//   twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
//   twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER,


// }
