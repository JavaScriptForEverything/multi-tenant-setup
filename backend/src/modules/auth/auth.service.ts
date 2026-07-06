import bcryptjs from "bcryptjs";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { config } from "@/config";
import { Request } from 'express'




export const isPasswordMatched = async (plainPassword: string, hashedPassword: string): Promise<boolean> => {

  if (!plainPassword || !hashedPassword) {
    throw new Error('Passwords must not be empty');
  }

  const isMatched = await bcryptjs.compare(plainPassword, hashedPassword);
  return isMatched;
};

export const generateTokens = (userId: string) => {
  const payload = { userId };
  // @ts-ignore
  const accessToken = jwt.sign(payload, config.jwt.access.secret as string, {
    expiresIn: config.jwt.access.expireIn,
  });

  // @ts-ignore
  const refreshToken = jwt.sign(payload, config.jwt.refresh.secret as string, {
    expiresIn: config.jwt.refresh.expireIn,
  });

  return { accessToken, refreshToken };
};

export const verifyAuthToken = async (accessToken: string): Promise<JwtPayload> => {
  return jwt.verify(accessToken, config.jwt.access.secret!) as JwtPayload
}


export const getUserIdFromAuthToken = async (req: Request): Promise<string> => {
  const errorMessage = 'you are not authenticated user, please login first'

  // const authToken = req.session?.accessToken || req.headers.authorization?.replace('Bearer ', '')
  const authToken = req.session?.accessToken 
  if (!authToken) throw new Error(errorMessage)

  const { userId } = await verifyAuthToken(authToken)
  if (!userId) throw Error(`user id is missing error`)

  return userId
}

export const sendTokenInCookie = async (req: Request, userId: string): Promise<void> => {
  const { accessToken, refreshToken } = await generateTokens(userId)

  req.session = { accessToken, refreshToken, userId } 		// before authController
}
export const removeTokenFromCookie = async (req: Request): Promise<void> => {
  req.session = null
}