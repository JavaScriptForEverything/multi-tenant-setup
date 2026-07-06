// src/modules/auth/auth.controller.ts
import crypto from 'node:crypto'
import { config } from "@/config";
import { isEmail } from 'validator'
import passport from 'passport'
import * as tokenService from '@/modules/auth/auth.service'
import { appError, catchAsync } from '@/shared/errors'
import { getDatabaseConnection, IQuery } from '@/infrastructure/database'
import { getUserModel } from '@/modules/user/user.model'
import { IApiResponse } from '@/shared/types/common.type'
import { IUserDocument } from '@/modules/user/user.type'
import { getCustomId } from '@/shared/utils'
import { RoleName } from '@/modules/user/user.constant'

import { 
  IAuthRegister, 
  IAuthActivate, 
  IAuthResendActivation, 
  IAuthLogin, 
  IAuthVerifyPasswordToken, 
  IAuthForgotPassword, 
  IAuthResetPassword, 
  IAuthUpdatePassword, 
  IAuthRequestEmailChange, 
  IAuthVerifyEmailChange 
} from '@/modules/auth/auth.validator'

// POST 	/api/auth/register
export const register = catchAsync<{}, IApiResponse<IUserDocument>, IAuthRegister, IQuery>(async (req, res, next) => {
	const email = req.body.email

	if(!email) return next(appError('email is mandatory', 400))
	if(req.subdomain) return next(appError('only main domain allow to create signup', 401, 'PermissionDenied' ))

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)

	const userFound = await UserModel.findOne({ email })
	if(userFound) return next(appError('This email already registered', 401 ))

	const filteredBody = {
		...req.body,
		designation: 'Owner',
		roleName: RoleName.SHOP_OWNER,
		expiresAt: new Date(),
		customId: await getCustomId({ 			// <= SHP001, SHP002...
			Model: UserModel,
			prefix: "SHP",
			numberLength: 3
		})
	}

	const user = await UserModel.create( filteredBody )
	if(!user) return next(appError('user insertion failed', 404 ))

	const userActivationToken = await user.getUserActivationToken()
	if(!user) return next(appError("User Creation Failed", 404 ))

	user.userActivationToken = userActivationToken; 	// => sendVerificationEmail user.verifyAuthToken used

	// try {
	// 	await sendVerificationEmail(user);
	// } catch (error) {
	// 	return next(appError("Failed to send verification email", 401, 'AuthError'));
	// }

	// don't delete this log, and Don't use replace all
	console.log({ userActivationToken })
	const devToken = config.nodeEnv === 'development' ? ` Token: ${userActivationToken}` : ''

	const IApiResponse: IApiResponse<IUserDocument> = {
		status: 'success',
		message: `Activation email sent. Please check your inbox. ${devToken}`,
		// count: users.length,
		// total,
		// data: users,
	}
	res.status(200).json( IApiResponse )
})

// GET  /api/auth/active-registration/:token
export const activeRegistration = catchAsync<{ token: string }, IApiResponse<IUserDocument>, void, IQuery>(async (req, res, next) => {
	const { token } = req.params;
	const hashedToken = crypto.createHash("sha256").update(token).digest("hex")

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)

	const user = await UserModel.findOne({ userActivationToken: hashedToken })
	if (!user) return next(appError('user not found', 401, 'AuthError'));

	await user.verifyEmailToken();

	// res.redirect(`${config.frontendUrl}/signin`);

	const IApiResponse: IApiResponse<IUserDocument> = {
		status: 'success',
	  message: 'your account is verified, now you can login',
	}
	res.status(200).json( IApiResponse )
});


// POST /api/auth/resend-activation-email
export const resendActivationEmail = catchAsync<{}, IApiResponse<IUserDocument>, IAuthResendActivation, IQuery>(async (req, res, next) => {
	const { email } = req.body;
	if (!email) return next(appError("Email is required"));

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)


	const user = await UserModel.findOne({ email });
	if (!user) return next(appError("User not found", 404 ));
	if (user.isVerified) return next(appError("Email already verified", 400 ));
	

	const userActivationToken = await user.getUserActivationToken() 
	user.userActivationToken = userActivationToken  	// => sendVerificationEmail user.verifyAuthToken used
	user.expiresAt = new Date()  											// reset expiry if you use expiry logic

	await user.save({ validateBeforeSave: false }) 

	try {
		// await sendVerificationEmail(user);
		console.log({ userActivationToken })
	} catch (err) {
		return next(appError("Failed to send verification email", 401, 'AuthError'));
	}

	const IApiResponse: IApiResponse<IUserDocument> = {
		status: 'success',
		message: "Verification email resent successfully.",
	}
	res.status(200).json( IApiResponse )
});




export const login = catchAsync<{}, IApiResponse<IUserDocument>, IAuthLogin, IQuery>(async (req, res, next) => {
  if (!req.body.username || !req.body.password) {
    return next(appError('Please provide username/email and password', 400));
  }

  passport.authenticate('user-local', {session: false}, async (err: any, user: any, info: any) => {
    if(err) return next(err);
    if(!user) return next(appError(info?.message || 'Invalid credentials', 401));
    
		await tokenService.sendTokenInCookie(req, user.id)
      
		const IApiResponse: IApiResponse<IUserDocument> = {
			status: 'success',
			message: 'Login successful',
		};
		res.status(200).json(IApiResponse);

  })(req, res, next);
});


// GET 	/api/auth/logout
export const logout = catchAsync<{}, IApiResponse<IUserDocument[]>, void, IQuery>(async (req, res, next) => {

	await tokenService.removeTokenFromCookie(req)

	const IApiResponse: IApiResponse<IUserDocument[]> = {
		status: 'success',
		message: 'logout successfully',
		// count: users.length,
		// total,
		// data: users,
	}
	res.status(200).json( IApiResponse )
})




// export const checkUser = catchAsync(async (req, res) => {
// 	const result = await authService.checkUserExists(req.body);

// 	const messages = [];
// 	if (result.emailExists) messages.push("Email already exists");
// 	if (result.usernameExists) messages.push("Username already exists");
// 	if (result.phoneExists) messages.push("Phone number already exists");

// 	const hasConflict = messages.length > 0;

// 	sendResponse(res, {
// 		statusCode: hasConflict ? httpStatus.CONFLICT : httpStatus.OK,
// 		success: !hasConflict,
// 		message: hasConflict ? messages.join(", ") : "All fields are available",
// 		data: result,
// 	});
// });


// PATCH  /api/auth/verify-password
export const verifyPasswordResetToken = catchAsync<{}, IApiResponse<IUserDocument[]>, IAuthVerifyPasswordToken, IQuery>(async (req, res, next) => {
	const { resetToken } = req.body;
	if (!resetToken) return next(appError('Must provide resetToken'));

	const digestToken = crypto.createHash('sha256').update(resetToken).digest('hex');

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)

	const user = await UserModel.findOne({ passwordResetToken: digestToken });
	if (!user) return next(appError(' Token has been expired'));

	const IApiResponse: IApiResponse<IUserDocument[]> = {
		status: 'success',
		message: 'Token Verified',
	}
	res.status(200).json( IApiResponse )
});





// POST 	/api/auth/forgot-password
export const forgotPassword = catchAsync<{}, IApiResponse<IUserDocument[]>, IAuthForgotPassword, IQuery>(async (req, res, next) => {
	const { email } = req.body
	if (!email) return next(appError('email fields is mandatory'))
	if (!isEmail(email)) return next(appError(`invalid email: ${email}`))

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)	

	const user = await UserModel.findOne({ email })
	if (!user) return next(appError(`you are not registerted user, please register first`))

	const resetToken = await user.getPasswordResetToken()

	try {
		// await sendMail({
		// 	to: email,
		// 	subject: 'Password Reset Token | BizLyne.com',
		// 	text: `resetToken: ${resetToken}`
		// })

		// BE WARN: don't dear to delete this log.
		console.log({ resetToken })

	} catch (error: unknown) {
		if (error instanceof Error) return next(appError(error.message))

		if (typeof error === 'string')
			return next(appError(error))
	}


	const IApiResponse: IApiResponse<IUserDocument[]> = {
		status: 'success',
		message: `token sent to ${email}`,
	}
	res.status(200).json( IApiResponse )
})

// PATCH 	/api/auth/reset-password
export const resetPassword = catchAsync<{}, IApiResponse<IUserDocument[]>, IAuthResetPassword, IQuery>(async (req, res, next) => {
	const { resetToken, password, confirmPassword } = req.body
	if (!resetToken || !password || !confirmPassword) return next(appError('must provide: resetToken, password, confirmPassword'))

	const digestToken = crypto.createHash('sha256').update(resetToken).digest('hex')
	if (!digestToken) return next(appError('passwordResetToken validation failed, please try again'))

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)

	const user = await UserModel.findOne({ passwordResetToken: digestToken })
	if (!user) return next(appError(`you are not registerted user, please register first`))

	user.password = password
	user.updatedAt = new Date()
	user.passwordResetToken = undefined
	user.isAlreadyHashed = false
	const updatedUser = await user.save({ validateBeforeSave: true })

	// updatedUser.password = ''

	// logout
	await tokenService.removeTokenFromCookie(req)

	const IApiResponse: IApiResponse<IUserDocument[]> = {
		status: 'success',
		message: 'password reset success full, please re-login with new password',
	}
	res.status(200).json( IApiResponse )
})


// PATCH 	/api/auth/update-password
export const updatePassword = catchAsync<{}, IApiResponse<IUserDocument[]>, IAuthUpdatePassword, IQuery>(async (req, res, next) => {
	const missingFieldsError = 'you must provide currentPassword, password, confirmPassword fields'

	const { currentPassword, password, confirmPassword } = req.body
	if (!currentPassword || !password || !confirmPassword) return next(appError(missingFieldsError))
	if (currentPassword === password) return next(appError(`please choose different password than currentPassword`))

	const userId = req.session?.userId
	if (!userId) return next(appError('you must be authenticated user.'))


	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)	

	const user = await UserModel.findById(userId).select("+password");
	if (!user) return next(appError(`no user found by id: ${userId} `))

	if (!user?.password) return next(appError('missing password from user document'))

	const isAuthenticated = await user.comparePassword(currentPassword)
	if (!isAuthenticated) return next(appError('your currentPassword is incorrect, did you forgot your password?'))

	user.password = password
	user.isAlreadyHashed = false
	const updatedUser = await user.save({ validateBeforeSave: true })

	// logout
	await tokenService.removeTokenFromCookie(req)

	const IApiResponse: IApiResponse<IUserDocument[]> = {
		status: 'success',
		message: 'password success successfully',
	}
	res.status(200).json( IApiResponse )
})





// POST /api/auth/request-email-change
export const requestEmailChange = catchAsync<{}, IApiResponse<IUserDocument[]>, IAuthRequestEmailChange, IQuery>(async (req, res, next) => {
  const { email } = req.body;
  const userId = (req as any).userId; // in real code typed properly

  // if(!userId) return next(appError('Not authenticated'))
  // if(!email || typeof email !== "string") return next(appError('email is required'))
  
  const normalizedEmail = email.trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return next(appError('Invalid email'))
  

	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)


  // // ensure new email not used by another user
  // const existing = await UserModel.findOne({ email });
  // if (existing) return next(appError('Email already in use'))

  // fetch current user (to send old-email alert + for atomic guard)
  const user = await UserModel.findById(userId);
  if (!user) return next(appError('user not found'))

	const { accessToken } = await tokenService.generateTokens(email)
  const verifyUrl = `${config.baseUrl}/api/auth/verify-email-change?token=${encodeURIComponent(accessToken)}&userId=${user._id}`;

  // send alert to OLD email
  const oldEmailHtml = `
    <p>We received a request to change your account email to <b>${normalizedEmail}</b>.</p>
    <p>If this was you, click the verification link sent to the new email address to confirm the change.</p>
    <p>If you did <strong>not</strong> request this change, please secure your account immediately.</p>
  `;

  // send verification to NEW email
  const newEmailHtml = `
    <p>Click to confirm your new email address:</p>
    <p><a href="${verifyUrl}">Confirm new email</a></p>
    <p>This link expires in 15 minutes.</p>
  `;


  // // Send both mails (don't block other work if one fails — but we will report failure)
  // try {
  //   await Promise.all([
  //     sendMail({ 
	// 			to: user.email, 
	// 			subject: "Email change attempt", 
	// 			html: oldEmailHtml, 
	// 			// text: `We received a request to change email to ${normalizedEmail}` 
	// 		}),
  //     sendMail({ 
	// 			to: normalizedEmail, 
	// 			subject: "Confirm your new email", 
	// 			html: newEmailHtml, 
	// 			// text: `Confirm: ${verifyUrl}` 
	// 		}),
  //   ]);
  // } catch (err) {
  //   console.error("sendMail error", err);
  // 	return next(appError('Failed to send verification emails'))
  // }

	const IApiResponse: IApiResponse<IUserDocument[]> = {
		status: 'success',
		message: `Verification sent to ${normalizedEmail}`,
	}
	res.status(200).json( IApiResponse )
});




// GET 	/api/auth/verify-email-change?token=...
export const verifyEmailChange = catchAsync<{}, IApiResponse<IUserDocument>, IAuthVerifyEmailChange, IQuery>(async (req, res, next) => {
	const { token, userId } = req.query
  if( !userId || !token) return next(appError('Token is required'))
  
  let payload: any;

  try {
		payload = await tokenService.verifyAuthToken(token as string)

  } catch (err: any) {
    console.error("token verify failed", err);
  	return next(appError('Invalid or expired token'))
  }

  const { userId: email } = payload;
  if(!email) return next(appError('Invalid token payload'))

		console.log({ email, userId })

	const subdomain = req.subdomain
	const databaseConnection = await getDatabaseConnection(req)
	const UserModel = getUserModel(databaseConnection)

	// const updatedUser = await UserModel.findOneAndUpdate(
	// 	{ _id: userId, 
	// 		// email: { $ne: email }, 
	// 	},
	// 	{ email },
	// 	{ new: true }
	// );

	const updatedUser = await UserModel.findByIdAndUpdate(userId, { email }, { new: true })
  if(!updatedUser) return next(appError('Email already taken or user not found'))

  // const user = await UserModel.findById(userId);
  // if(!user) return next(appError( 'User not found'))
		
	let redirectUrl = `${config.frontendUrl}/dashboard/settings?settingsTab=profile&tab=update_email`
	if(subdomain) redirectUrl = `${redirectUrl.replace('://', `://${subdomain}.`)}`

	const roleName = subdomain ? 'shop-owner' : 'admin'
	redirectUrl = `${redirectUrl.replace('dashboard', `${roleName}`)}`

	// res.redirect(redirectUrl);

	res.status(200).json({
		status: 'success',
		// message: 'Email updated successfully',
		message: redirectUrl,
	})
})