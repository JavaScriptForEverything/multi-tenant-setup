// config/passport.config.ts
import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';

import { getDatabaseConnection } from '@/infrastructure/database';
import { appError } from '@/shared/errors'
import { getUserModel } from '@/modules/user';
import { getCustomerModel } from '@/modules/customer'
import { isPasswordMatched} from '@/modules/auth';


passport.use('user-local', new LocalStrategy(
  {
    usernameField: 'username',
    passwordField: 'password',
    passReqToCallback: true,
  },
  async (req, _username, password, done) => {
    try {
      const { username } = req.body;
      
      const filter = {
        isActive: true,
        $or: [
          { email: username },
          { username: username },
          { phone: username },
        ],
      };

      const databaseConnection = await getDatabaseConnection(req);
      const UserModel = getUserModel(databaseConnection);
      const user = await UserModel.findOne(filter).select('+password');
      if(!user || user.expiresAt) return done(appError(`No user found with this ${username}`, 401, 'AuthError'), false);
				 
      const isPasswordVerified = await isPasswordMatched(password, user.password);
      if(!isPasswordVerified) return done(appError(`Wrong password`, 401, 'AuthError'), false);

      return done(null, user);

    } catch (err: unknown) {
      if (err instanceof Error) {
        return done(appError(err.message, 401, 'AuthError'), false);
      }
      return done(appError('Authentication failed', 401, 'AuthError'), false);
    }
  }
));

// Customer Strategy (for customers)
passport.use('customer-local', new LocalStrategy(
  {
    usernameField: 'phone',
    passwordField: 'password',
    passReqToCallback: true,
  },
  async (req, _phone, password, done) => {
    try {
      const { phone } = req.body;
      
      if (!req.subdomain) {
        return done(appError('Subdomain required', 400, 'AuthError'), false);
      }

      const databaseConnection = await getDatabaseConnection(req);
      const CustomerModel = getCustomerModel(databaseConnection);

      const customer = await CustomerModel.findOne({
        isActive: true,
        phone: phone,
      }).select('+password');

      if (!customer) {
        return done(appError(`No customer found with phone ${phone}`, 401, 'AuthError'), false);
      }

      const isPasswordVerified = isPasswordMatched(password, customer.password);
      if (!isPasswordVerified) {
        return done(appError(`Wrong password`, 401, 'AuthError'), false);
      }

      return done(null, customer);
    } catch (err: unknown) {
      if (err instanceof Error) {
        return done(appError(err.message, 401, 'AuthError'), false);
      }
      return done(appError('Authentication failed', 401, 'AuthError'), false);
    }
  }
));

export default passport;