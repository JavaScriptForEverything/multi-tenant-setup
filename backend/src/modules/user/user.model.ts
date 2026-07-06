import { Schema, Connection, Query } from "mongoose";
import bcryptjs from "bcryptjs";
import crypto from 'node:crypto'
import { config } from "@/config";

import { getModel, customTransform } from '@/infrastructure/database'
import { imageSchema } from '@/shared/base/common.model'
import { baseSchema } from '@/shared/base/base.model'

import { Gender, ModelCollection } from '@/constants'
import { EmploymentType, RoleName } from '@/modules/user/user.constant'

import type { IUserDocument, IUserModel } from './user.type'

const userSchema = new Schema<IUserDocument, IUserModel>({
  // reportingBoss: {
  //   type: Schema.Types.ObjectId,
  //   ref: ModelCollection.HRMUser
  // },

  shops: [{ 
    type: Schema.Types.ObjectId, 
    ref: ModelCollection.Shop
  }],
  
  branches: [{
    type: Schema.Types.ObjectId,
    ref: ModelCollection.Branch
  }],

  role: {
    type: Schema.Types.ObjectId,
    ref: ModelCollection.Role,
		required: true,
  },

  roleName: {
    type: String,
    required: true,
    trim: true,
    enum: {
      values: Object.values(RoleName),
      message: `field "{PATH}" must be one of: ${Object.values(RoleName).join(' | ')}`
    },
    default: RoleName.SHOP_OWNER
  },



  customId: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    minlength: [3, "Custom ID must be at least 3 characters"],
    maxlength: [50, "Custom ID must not exceed 50 characters"]
  },

  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    minlength: [3, "Username must be at least 3 characters"],
    maxlength: [50, "Username must not exceed 50 characters"]
  },

  name: {
    type: String,
    required: true,
    trim: true,
    minlength: [2, "Name must be at least 2 characters"],
    maxlength: [100, "Name must not exceed 100 characters"]
  },

  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"]
  },

  password: { 
    type: String, 
    required: true,
		select: false,
    minlength: [6, "Password must be at least 6 characters"]
  },
	confirmPassword: {
		type: String,
		validate: function(this: IUserDocument, confirmPassword: string, ) {
			return this.password === confirmPassword
		},
	},


  isAlreadyHashed: { 
    type: Boolean,
    default: false
  },

  profilePicture: imageSchema,
  nidPicture: imageSchema,

  nid: { 
    type: String,
    trim: true,
    minlength: [5, "NID must be at least 5 characters"],
    maxlength: [50, "NID must not exceed 50 characters"]
  },

  bloodGroup: { 
    type: String,
    trim: true,
    uppercase: true,
    enum: {
      values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      message: "Please provide a valid blood group"
    }
  },

  phone: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    minlength: [10, "Phone number must be at least 10 characters"],
    maxlength: [20, "Phone number must not exceed 20 characters"]
  },

  gender: {
    type: String,
    trim: true,
    enum: {
      values: Object.values(Gender),
      message: `field "{PATH}" must be one of: ${Object.values(Gender).join(' | ')}`
    }
  },

  skills: [{
    type: String,
    trim: true,
    lowercase: true,
    minlength: [2, "Skill must be at least 2 characters"],
    maxlength: [50, "Skill must not exceed 50 characters"]
  }],

  presentAddress: {
    street: { 
      type: String,
      trim: true,
      maxlength: [200, "Street must not exceed 200 characters"]
    },
    city: { 
      type: String,
      trim: true,
      maxlength: [100, "City must not exceed 100 characters"]
    },
    zipCode: { 
      type: String,
      trim: true,
      maxlength: [20, "Zip code must not exceed 20 characters"]
    },
    country: { 
      type: String,
      trim: true,
      maxlength: [100, "Country must not exceed 100 characters"]
    }
  },

  permanentAddress: {
    street: { 
      type: String,
      trim: true,
      maxlength: [200, "Street must not exceed 200 characters"]
    },
    city: { 
      type: String,
      trim: true,
      maxlength: [100, "City must not exceed 100 characters"]
    },
    zipCode: { 
      type: String,
      trim: true,
      maxlength: [20, "Zip code must not exceed 20 characters"]
    },
    country: { 
      type: String,
      trim: true,
      maxlength: [100, "Country must not exceed 100 characters"]
    }
  },

  employmentType: {
    type: String,
    trim: true,
    enum: {
      values: Object.values(EmploymentType),
      message: `field "{PATH}" must be one of: ${Object.values(EmploymentType).join(' | ')}`
    },
    default: EmploymentType.FULL_TIME
  },

  joiningDate: { 
    type: Date
  },

  dateOfBirth: { 
    type: Date
  },

  designation: {
    type: String,
    trim: true,
    minlength: [2, "Designation must be at least 2 characters"],
    maxlength: [50, "Designation must not exceed 50 characters"]
  },

  bankDetails: {
    accountNumber: { 
      type: String,
      trim: true,
      maxlength: [50, "Account number must not exceed 50 characters"],
    	set: (v: number | null) => v == null ? 0 : v
    },
    bankName: { 
      type: String,
      trim: true,
      maxlength: [100, "Bank name must not exceed 100 characters"]
    },
    ifscCode: { 
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [20, "IFSC code must not exceed 20 characters"]
    }
  },

  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point"
    },
    coordinates: [{
      type: Number,
      required: true,
      default: 0,
      min: [-180, "Longitude must be between -180 and 180"],
      max: [180, "Longitude must be between -180 and 180"],
    	set: (v: number | null) => v == null ? 0 : v
    }],
    radius: {
      type: Number,
      default: 0,
      min: [0, "Radius must be a positive number"],
      max: [10000, "Radius must not exceed 10000 meters"],
    	set: (v: number | null) => v == null ? 0 : v
    },
    address: { 
      type: String,
      trim: true,
      maxlength: [500, "Address must not exceed 500 characters"]
    }
  },

  teamId: { 
    type: Schema.Types.ObjectId
  },

  userActivationToken: String, 
  emailActivationToken: String, 
  passwordResetToken: String, 

  expiresAt: {
    type: Date,
    index: { 
			expires: parseFloat(config.tokenExpireIn!) * 60 
		}
  },

  isVerified: { 
    type: Boolean, 
    default: false 
  },


}, {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: function (doc, ret: any) {
      const imageFields = ['profilePicture', 'nidPicture']
      customTransform(ret, imageFields)
      return ret;
    }
  },
})
userSchema.add(baseSchema) 	// Add base fields







userSchema.pre('save', async function(next) {
	if( !this.isModified('password') ) return

	this.password = await bcryptjs.hash(this.password, 12)
	this.confirmPassword = undefined
	next()
})


userSchema.methods.getUserActivationToken = async function () {
  const userActivationToken = crypto.randomBytes(24).toString("hex");

  this.userActivationToken = crypto
    .createHash("sha256")
    .update(userActivationToken)
    .digest("hex");

  await this.updateOne(
    { userActivationToken: this.userActivationToken },
    { validateBeforeSave: false }
  );

  return userActivationToken;
};


userSchema.methods.getPasswordResetToken = async function () {
  const resetToken = crypto.randomBytes(3).toString("hex");

  this.passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  await this.save({ validateBeforeSave: false })

  return resetToken;
};

userSchema.methods.verifyEmailToken = async function () {
  this.userActivationToken = undefined;
  this.verified = true;
  this.expiresAt = undefined;

  await this.save({ validateBeforeSave: false });
}

userSchema.methods.comparePassword = async function (password: string) {
  return await bcryptjs.compare(password, this.password)
}



export const getUserModel = (connection: Connection): IUserModel => {
  return getModel(connection, ModelCollection.User, userSchema)
  // return getModel<IUserDocument, IUserModel>( connection, ModelCollection.User, userSchema)
}

