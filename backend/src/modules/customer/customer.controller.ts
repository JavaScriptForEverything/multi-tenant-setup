import { promisify } from 'node:util'
import type { IApiResponse } from '@/shared/types/common.type'
import { appError, catchAsync } from '@/shared/errors'
import { getDatabaseConnection, apiFeatures  } from '@/infrastructure/database'
import * as fileService from '@/infrastructure/storage/file.service'

import { ICustomerDocument } from './customer.type'
import { getCustomerModel } from './customer.model'



// GET 	/api/customers
export const getAll = catchAsync(async (req, res) => {

  const databaseConnection = await getDatabaseConnection(req)
  const CustomerModel = getCustomerModel(databaseConnection)

  const { query, total } = await apiFeatures(CustomerModel, req.query)
  const customers = await query

	const IApiResponse: IApiResponse<ICustomerDocument[]> = {
		status: 'success',
    total,
		count: customers.length,
		data: customers,
	}
	res.status(200).json( IApiResponse )
});


// POST 	/api/customers
export const create = catchAsync(async (req, res, next) => {
  // const user_id = new Types.ObjectId
  // payload.password = payload.password || payload.phone;
  // payload.userId = payload.userId || user_id
  // payload._id = user_id

  // payload.phone = Number(payload.phone)
	const { userId } = req.params
  if(!userId) return next(appError('you are not authenticated user', 401, 'AuthError'));
	


  if (req.body.profilePicture) {
    const dataUrl = req.body.profilePicture;

    const { error, image: profilePicture } = await fileService.uploadFile(dataUrl, "/customers");
    if(error) return next(appError(`customer i: profilePicture upload error: ${error}`));

    req.body.profilePicture = profilePicture;
  }

	const filteredBody = req.body
	filteredBody.createdBy = userId

	const databaseConnection = await getDatabaseConnection(req);
  const CustomerModel = getCustomerModel(databaseConnection);

  const customer = await CustomerModel.create(filteredBody);
  if(!customer) return next(appError(`customer creation failed`));

	const IApiResponse: IApiResponse<ICustomerDocument> = {
		status: 'success',
    message: "customer created successfully",
	}
	res.status(200).json( IApiResponse )
});


// GET 	/api/customers/:customerId
export const getById = catchAsync(async (req, res, next) => {
  const customerId = req.params.customerId 
  // const customerId = req.params.customerId || req.params.userId

	const databaseConnection = await getDatabaseConnection(req);
  const CustomerModel = getCustomerModel(databaseConnection);

  const customer = await CustomerModel.findById(customerId);
  if(!customer) return next(appError(`no customer found`, 404));

	const IApiResponse: IApiResponse<ICustomerDocument> = {
		status: 'success',
    data: customer
	}
	res.status(200).json( IApiResponse )
});

// PATCH 	/api/customers/:customerId
export const updateById = catchAsync(async (req, res, next) => {
  try {
    const customerId = req.params.customerId 
    // const customerId = req.params.customerId === 'me' ? req.params.userId : req.params.customerId

		const filteredBody = req.body

    // if (req.body.profilePicture?.startsWith('data')) {
    //   const { error, image: profilePicture } = await fileService.uploadFile(req.body.profilePicture, '/customers')
    //   if (error) return next(appError( `profilePicture image upload error: ${error}`))
    //   req.body.profilePicture = profilePicture
    // } else {
    //   delete req.body.profilePicture;
    // }

    const databaseConnection = await getDatabaseConnection(req)
    const CustomerModel = getCustomerModel(databaseConnection);

    const customer = await CustomerModel.findByIdAndUpdate(customerId, filteredBody, { new: true, runValidators: true })
    if(!customer) return next(appError('update customer failed', 404 ))

		const IApiResponse: IApiResponse<ICustomerDocument> = {
			status: 'success',
			data: customer
		}
		res.status(200).json( IApiResponse )


  } catch (err: unknown) {
    setTimeout(() => {
      if(req.body.profilePicture?.secure_url) promisify(fileService.removeFile)(req.body.profilePicture.secure_url)
    }, 1000)

    if(err instanceof Error) next(appError(err.message))
    if(typeof err === 'string') next(appError(err))
  }
});


// DELETE 	/api/customers/:customerId
export const deleteById = catchAsync(async (req, res, next) => {
  const customerId = req.params.customerId 
  // const customerId = req.params.customerId || req.params.userId

    const databaseConnection = await getDatabaseConnection(req)
    const CustomerModel = getCustomerModel(databaseConnection);

		// const filteredBody = { isDeleted: true }
    // const customer = await CustomerModel.findByIdAndUpdate(customerId, filteredBody, { new: true, runValidators: true })
    // if(!customer) return next(appError('update customer failed', 404 ))

    const customer = await CustomerModel.findByIdAndDelete(customerId)
    if(!customer) return next(appError('delete customer failed', 404 ))

		const IApiResponse: IApiResponse<ICustomerDocument> = {
			status: 'success',
			data: customer
		}
		res.status(204).json( IApiResponse )
});


// // POST 	/api/customers/login 	: Because POST not send cookie on { sameSite: 'lax' } 
// export const login: RequestHandler = catchAsync(async (req, res, next) => {
//   if (!req.body.phone || !req.body.password) return next(new AppError(400, 'please provide username and password'))

//   passport.authenticate('local', async (err: unknown, user: any) => {
//     if (err) return next(err)
//     if (!user) return next(appError( 'customer not found'))


//     await authUtils.sendTokenInCookie(req, user._id)

//     sendResponse(res, {
//       statusCode: httpStatus.OK,
//       success: true,
//       message: 'login successfully',
//       // data: { token: accessToken }
//       // data: {
//       //   userId: user._id,
//       //   token: req.session?.accessToken,
//       // }
// 			data: null
//     });

//   })(req, res, next)
// })

// // GET 	/api/customer/logout 	: Because POST not send cookie on { sameSite: 'lax' } 
// export const logout: RequestHandler = catchAsync(async (req, res, next) => {

//   await authUtils.removeTokenFromCookie(req)
//   sendResponse(res, {
//     statusCode: httpStatus.OK,
//     success: true,
//     message: 'logout successfully',
//     data: null
//   });
// })





// // POST 	/api/customers
// export const createMultipleCustomers = catchAsync(async (req, res, next) => {
//   const customerInfo = req.body;
//   const subDomain = req.get("x-sub-domain");

//   const customer = await customerService.createMultipleCustomerIntoDB(
//     customerInfo,
//     subDomain as string
//   );
//   if (!customer) return next(appError( 'customer not found'))

//   sendResponse(res, {
//     statusCode: httpStatus.CREATED,
//     success: true,
//     message: "customer import successfully",
//     data: customer,
//   });
// });


// export const updateCustomer = catchAsync(async (req, res) => {
//   const customerId = req.params.customerId || req.params.userId
//   const customerInfo = req.body;
//   const subDomain = req.get("x-sub-domain")!;

//   const result = await customerService.updateCustomerIntoDB(
//     customerInfo,
//     subDomain,
//     customerId
//   );

//   sendResponse(res, {
//     statusCode: httpStatus.CREATED,
//     success: true,
//     message: "Customer updated successfully",
//     data: result,
//   });
// });




/*
const createCustomerIntoDB = async (payload: any, subdomain: string) => {

  return newCustomer;
};

const loginCustomer = async (payload: Partial<ICustomer>, subDomain: string) => {

  const dbConnection: Connection = await connectToSubDomainDB(subDomain);
  const SubdomainCustomerModel = getCustomerModel(dbConnection);
  const user = await SubdomainCustomerModel.findOne({ phone: Number(payload.phone) }).select("+password");

  if (!user || !(await isPasswordMatched(payload.password!, user.password))) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid username or password");
  }
  return generateTokens(user._id);
};


const createMultipleCustomerIntoDB = async (
  payload: ICustomer[],
  subdomain: string
) => {
  const dbConnection: Connection = await connectToSubDomainDB(subdomain);
  const CustomerModel = getCustomerModel(dbConnection);

  // Normalize payload
  const normalizedData = await Promise.all(
    payload.map(async (data) => {
      return {
        ...data,
        name: data.name?.trim(),
        phone: data.phone,
        email: data.email?.trim(),
        creditLimit: data.creditLimit !== undefined ? Number(data.creditLimit) : -1,
        taxNumber: data.taxNumber?.trim() || undefined,
        totalAmount: data.totalAmount ? Number(data.totalAmount) : 0,
        totalPaid: data.totalPaid ? Number(data.totalPaid) : 0,
        isActive:
          typeof data.isActive === "string"
            ? (data.isActive as string).toLowerCase() === "true"
            : data.isActive ?? true,
        country: data.country?.trim(),
        city: data.city?.trim(),
        address: data.address?.trim(),
        shippingCountry: data.shippingCountry?.trim(),
        shippingCity: data.shippingCity?.trim(),
        shippingAddress: data.shippingAddress?.trim(),
        password: data.password?.trim() || data.phone, // fallback password
      };
    })
  );

  // Check duplicate phones
  const phones = normalizedData.map((c) => c.phone);
  const existing = await CustomerModel.find({ phone: { $in: phones } });

  if (existing.length > 0) {
    throw new Error(
      `Duplicate phone(s) found: ${existing.map((c) => c.phone).join(", ")}`
    );
  }

  // Insert into DB
  const newCustomers = await CustomerModel.insertMany(normalizedData, {
    ordered: false, // continue inserting even if some fail
  });

  return newCustomers;
};


const getAllCustomerFromDB = async (subdomain: string) => {
  const dbConnection: Connection = await connectToSubDomainDB(subdomain);
  const CustomerModel = getCustomerModel(dbConnection);
  const result = await CustomerModel.find();

  return result;
};


const getACustomerFromDB = async (_id: string, subdomain: string) => {
  const dbConnection: Connection = await connectToSubDomainDB(subdomain);
  const CustomerModel = getCustomerModel(dbConnection);
  const result = await CustomerModel.findById(_id);

  return result;
};
const deleteCustomerFromDB = async (id: string, subDomain: string) => {
  const dbConnection: Connection = await connectToSubDomainDB(subDomain);
  const CustomerModel = getCustomerModel(dbConnection);
  // Find the Customer by ID and mark as deleted or remove entirely
  const result = await CustomerModel.findOneAndUpdate(
    { _id: id },
    { $set: { isDeleted: true } }, // or use { deletedAt: new Date() }, etc.
    { new: true }

  );

  return result;
};

const updateCustomerIntoDB = async (
  customerInfo: ICustomer,
  subDomain: string,
  id: string
) => {

  const dbConnection: Connection = await connectToSubDomainDB(subDomain);
  const CustomerModel = getCustomerModel(dbConnection);
  const result = await CustomerModel.findOneAndUpdate(
    { _id: id },
    { $set: customerInfo },
    { new: true }
  );

  return result;
};

*/ 