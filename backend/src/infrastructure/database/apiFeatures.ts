import type { Document, Model, Query as MongooseQuery } from 'mongoose';
import { Types } from 'mongoose';
import type { ParsedQs } from 'qs';

/*
	{{origin}}/api/products
		?_page=2
		&_limit=3
		&_sort=-createdAt,user
		&_search= riajul,email,name 																		// find text 'riajul' in email, or name or ... any of  field
		&_fields=name,price,createdAt

		&_filter[price]=300 																						// find price with exact value
		&_filter[color]=blue 																						// to find in property
		&_filter[colors]=blue 																					// to find in array property
		&_filter[presentAddress.street]=dhaka 													// to find in nested object

		&_range[price]=700&_range[price]=800 														// find by price range 	

		&_range[createdAt]=2025-02-07 																	// find by date range 	: start date
		&_range[createdAt]=2025-02-08 																	// find by date range 	: nd date

		&_isDeleted=true 																								// only shows inactive docs
		&_isDeleted=false 																							// only shows active docs
		&_isDeleted=all 																								// shows all docs only for admin only


  const { query, total } = await apiFeatures(Category, req.query, filter)
  const categories = await query

  res.status(200).json({
    status: 'success',
    count: categories.length,
    total,
    data: categories,
	})
*/


export interface IQuery extends ParsedQs {
  _page?: string;
  _limit?: string;
  _sort?: string;
  _fields?: string;
  _search?: string;
  _filter?: Record<string, any>;
  _range?: Record<string, string | string[]>;
	_isDeleted?: 'true' | 'false' | 'all'
};

type ApiFeaturesResponse<T extends Document> = {
  query: MongooseQuery<T[], T>;
  total: number;
};

export const apiFeatures = async <T extends Document>( Model: Model<T>, query: IQuery, newFilter: Record<string, any> = {}): Promise<ApiFeaturesResponse<T>> => {
  const page = +(query._page || 1);
  const limit = +(query._limit || 20);
  const skip = page <= 0 ? 0 : (page - 1) * limit;

  const sort = query._sort?.toString().trim().split(',').join(' ') || '-createdAt';
  const select = query._fields?.toString().trim().split(',').join(' ') || '-__v';

  // Search
  const search = query._search?.toString().trim().split(',') || ['', ''];
  const [searchValue, ...searchFields] = search;

  let searchObj: Record<string, any> = {};

  if(search[1]) {
    searchObj = {
      $or: searchFields.map((f) => ({ [f] : { $regex: searchValue, $options: 'i' } })),
    };
  }

  // Filters
  const normalizedFilter: Record<string, any> = {};
  if (query._filter) {
    for (const [key, value] of Object.entries(query._filter)) {
      // Convert string ObjectId to actual Types.ObjectId
      const val = /^[a-fA-F0-9]{24}$/.test(value) ? new Types.ObjectId(value) : value;
      if (typeof val === 'string' && val.includes(',')) {
        normalizedFilter[key] = { $in: val.split(',').map((v) => (/^[a-fA-F0-9]{24}$/.test(v) ? new Types.ObjectId(v) : v)) };
      } else {
        normalizedFilter[key] = val;
      }
    }
  }

  const _filter = { ...normalizedFilter, ...newFilter };

  // Range filters
  const rangeFilters: Record<string, any> = {};
  if (query._range) {
    for (const [key, value] of Object.entries(query._range)) {
      const values = Array.isArray(value) ? value : [value];
      if (key === 'createdAt') {
        const min = new Date(values[0]);
        const max = values[1] ? new Date(values[1]) : undefined;
        rangeFilters[key] = max ? { $gte: min, $lte: max } : { $gte: min };
      } else {
        const nums = values.map(Number);
        rangeFilters[key] = nums.length > 1 ? { $gte: nums[0], $lte: nums[1] } : { $gte: nums[0] };
      }
    }
  }


	let deletedFilter: Record<string, any> = {};

	// default behavior → exclude deleted
	if(query._isDeleted === 'true') deletedFilter.isDeleted = { "$eq": true}
	else if (query._isDeleted === 'false') deletedFilter.isDeleted = { "$eq": false}
	else if (query._isDeleted === 'all') {} 													// no filter → include both
	else deletedFilter.isDeleted = { "$ne": true }
	

	const filter = {
		...searchObj,
		..._filter,
		...rangeFilters,
		...deletedFilter,
	};




  const total = await Model.countDocuments(filter);
  const queryObj = Model.find(filter).skip(skip).limit(limit).sort(sort).select(select);

  return { query: queryObj, total };
};



/* Example: GET /api/categories

export const getCategories: RequestHandler = catchAsync(async (req, res, next) => {
  let filter = {};
  const { query, total } = await apiFeatures(Category, req.query, filter);

  const categories = await query;

  const IApiResponse: IApiResponse<CategoryDocument[]> = {
    status: 'success',
    count: categories.length,
    total,
    data: categories,
  };

  res.status(200).json(IApiResponse);
});
*/











