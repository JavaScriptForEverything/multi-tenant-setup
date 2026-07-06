import express from "express";
// import validateRequest from "@/app/middlewares/validateRequest";
// import { userValidation } from "@/app/modules/user/user.validation";
import * as authMiddleware from "@/modules/auth/auth.middleware";
import * as authController from "@/modules/auth/auth.controller";


// => /api/auth/
export const router = express.Router();

router
	.post( "/register", // 👈 Include subDomain in the route
		// validateRequest(userValidation.createUserValidationSchema),
		authController.register
	)
  .get("/active-registration/:token", authController.activeRegistration)
// router.post("/verify-email", authController.activateUser);

router.post("/resend-activation-email", authController.resendActivationEmail);

router.post(
  "/login",
  // validateRequest(userValidation.signInUserValidationSchema),
  authController.login
);
// router.post("/check", authController.checkUser);



router
  .get('/logout', authController.logout)
  .post('/forgot-password', authController.forgotPassword)
  .patch('/reset-password', authController.resetPassword)
  .patch('/verify-password', authController.verifyPasswordResetToken)
  .patch('/update-password', authMiddleware.protect, authController.updatePassword)

  .post('/request-email-change', authMiddleware.protect, authController.requestEmailChange)
  .get('/verify-email-change', authMiddleware.protect, authController.verifyEmailChange)


