import { Schema, Connection } from "mongoose"
import bcryptjs from "bcryptjs"
import { getModel, customTransform  } from '@/infrastructure/database'
import { ModelCollection } from '@/constants/model.constant'
import { baseSchema } from '@/shared/base/base.model'
import { imageSchema } from '@/shared/base/common.model'

import { ICustomerDocument, ICustomerModel } from './customer.type'
/*
{
  "name": "riajul",
  "phone": "01957500605",
  "userId": "6864b705670e65539cafaaf5",
  "password": "Aa!12345",
  "profilePicture": "data:data"
}
*/

const customerSchema = new Schema<ICustomerDocument, ICustomerModel>({
  createdBy: { 
    type: Schema.Types.ObjectId, 
    ref: ModelCollection.User, 
    required: true,
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  

  name: { 
    type: String, 
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  
  // phone: {
  //   type: String,
  //   required: [true, 'Phone number is required'],
  //   unique: true,
  //   validate: {
  //     validator: function(v: number) {
  //       return /^\d{10,15}$/.test(v.toString());
  //     },
  //     message: 'Phone number must be between 10 and 15 digits'
  //   }
  // },
  
  // email: { 
  //   type: String, 
  //   trim: true, 
  //   lowercase: true,
  //   validate: {
  //     validator: function(v: string) {
  //       return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  //     },
  //     message: 'Please enter a valid email address'
  //   }
  // },
  
  creditLimit: { 
    type: Number, 
    default: -1,
    min: [-1, 'Credit limit cannot be less than -1']
  },
  
  taxNumber: { 
    type: String, 
    required: false,
    trim: true,
    maxlength: [50, 'Tax number cannot exceed 50 characters']
  },
  
  totalAmount: { 
    type: Number, 
    default: 0,
    min: [0, 'Total amount cannot be negative'],
    set: (v: number | null) => v == null ? 0 : v
  },
  
  totalPaid: { 
    type: Number, 
    default: 0,
    min: [0, 'Total paid cannot be negative'],
    set: (v: number | null) => v == null ? 0 : v
  },
  
  profilePicture: imageSchema,
  
  country: { 
    type: String,
    trim: true,
    maxlength: [100, 'Country name cannot exceed 100 characters']
  },
  
  city: { 
    type: String,
    trim: true,
    maxlength: [100, 'City name cannot exceed 100 characters']
  },
  
  address: { 
    type: String,
    trim: true,
    maxlength: [500, 'Address cannot exceed 500 characters']
  },
  
  
  shippingAddress: { 
    type: String,
    trim: true,
    maxlength: [500, 'Shipping address cannot exceed 500 characters']
  },
  
  password: { 
    type: String, 
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters long']
  },
  
  newPassword: { 
    type: String,
    minlength: [6, 'New password must be at least 6 characters long']
  },
  
  roleName: { 
    type: String, 
    default: "customer",
    lowercase: true,
    trim: true,
    enum: {
      values: ["customer", "admin", "manager"],
      message: '{VALUE} is not a valid role'
    }
  },
  
  dateOfBirth: { 
    type: Date,
    validate: {
      validator: function(v: Date) {
        return !v || v <= new Date();
      },
      message: 'Birth date cannot be in the future'
    }
  },
  
  gender: {
    type: String,
    enum: {
      values: ["male", "female", "others", null],
      message: '{VALUE} is not a valid gender'
    },
    lowercase: true,
    default: null
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function (doc, ret: any) {
      const imageFields = ['profilePicture'];
      customTransform(ret, imageFields);
      return ret;
    }
  }
});

customerSchema.add(baseSchema) 	// Add base fields
// Add indexes for better query performance
// customerSchema.index({ phone: 1 });
customerSchema.index({ email: 1 });
customerSchema.index({ userId: 1 });
customerSchema.index({ isDeleted: 1, isActive: 1 });

// // Clear password from response
// customerSchema.post("save", function (doc, next) {
//   doc.password = "";
//   next();
// });

customerSchema.methods.comparePassword = async function (this, password: string) {
  return await bcryptjs.compare(password, this.password)
}

export const getCustomerModel = (connection: Connection) => {
  return getModel(connection, ModelCollection.Customer, customerSchema)
};
