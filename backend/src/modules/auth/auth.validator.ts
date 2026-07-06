// src/validators/auth.validator.ts
import { z } from "zod";
import { auditFieldsShape, zodBase } from '@/shared/validators/base.validator'

export const authRegister = zodBase.extend({
  email: z.string().email(),
  password: z.string().min(6),
  confirmPassword: z.string().min(6),
  username: z.string().min(3).max(50).optional(),
  name: z.string().min(2).max(100).optional(),
  phone: z.string().min(10).max(20).optional(),
  designation: z.string().min(2).max(50).optional()
})

export const authActivate = z.object(auditFieldsShape)

export const authResendActivation = z.object({
  email: z.string().email()
})

export const authLogin = z.object({
  username: z.string(),
  password: z.string().min(6)
})

export const authVerifyPasswordToken = z.object({
  resetToken: z.string()
})

export const authForgotPassword = z.object({
  email: z.string().email()
})

export const authResetPassword = z.object({
  resetToken: z.string(),
  password: z.string().min(6),
  confirmPassword: z.string().min(6)
})

export const authUpdatePassword = z.object({
  currentPassword: z.string().min(6),
  password: z.string().min(6),
  confirmPassword: z.string().min(6)
})

export const authRequestEmailChange = z.object({
  email: z.string().email()
})

export const authVerifyEmailChange = z.object(auditFieldsShape)

export type IAuthRegister = z.infer<typeof authRegister>
export type IAuthActivate = z.infer<typeof authActivate>
export type IAuthResendActivation = z.infer<typeof authResendActivation>
export type IAuthLogin = z.infer<typeof authLogin>
export type IAuthVerifyPasswordToken = z.infer<typeof authVerifyPasswordToken>
export type IAuthForgotPassword = z.infer<typeof authForgotPassword>
export type IAuthResetPassword = z.infer<typeof authResetPassword>
export type IAuthUpdatePassword = z.infer<typeof authUpdatePassword>
export type IAuthRequestEmailChange = z.infer<typeof authRequestEmailChange>
export type IAuthVerifyEmailChange = z.infer<typeof authVerifyEmailChange>