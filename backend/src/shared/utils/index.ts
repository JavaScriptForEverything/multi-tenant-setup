import 'dotenv/config'
import { Model } from 'mongoose'


// type TempObj = {
// 	[key: string]: unknown
// }



export const getDataUrlSize = (dataUrl: string) => {
	if( !dataUrl?.startsWith('data') ) throw new Error(`'${dataUrl}' is not valid dataUrl`) 
	
	const base64 = dataUrl.split(';base64,').pop()
	if(!base64) throw new Error(`base64: ${base64} is empty`)

	const buffer = Buffer.from(base64, 'base64')
	return buffer.byteLength
}


export const filterObjectByArray = (body={}, allowedFields=['']) => {
	const tempObj:any = {}

	Object.entries(body).forEach(([key, value]) => {
		if(allowedFields.includes(key)) tempObj[key] = value
	})

	return tempObj
}






export const parseTimeToMinutes = (timeStr: string): number => {
	const [hours, minutes] = timeStr.split(':').map(Number);
	return hours * 60 + minutes;
};

export const isEndTimeGetherThanStartTime = function(startTime: string, endTime: string): boolean {
	if (!startTime || !endTime) return true; 
	
	const startMinutes = parseTimeToMinutes(startTime);
	const endMinutes = parseTimeToMinutes(endTime);
	
	return endMinutes > startMinutes;
};


export const isEndDateGreaterThanStartDate = (startDate: string, endDate: string): boolean => {
	if (!startDate || !endDate) return true; 
	
	const startDateTime = new Date(startDate).getTime();
	const endDateTime = new Date(endDate).getTime();
	
	return endDateTime > startDateTime;
};



//-----------[ customId ]---------

// type GetCustomId = {
// 	Model: any
// 	filteredField?: string
// 	numberLength?: number
// 	addValue?: string
// }

// // => 20241215001 (YYYYMMDD + 001)
// export const getCustomId = async ({ Model, filteredField,  numberLength=3, addValue }: GetCustomId) => {
// 	const today = new Date();

// 	const datePart = today.toISOString().split("T")[0].replace(/-/g, ""); 									// <= YYYYMMDD
// 	const value = addValue ?  addValue.slice(0,numberLength-1).toUpperCase() : datePart 		// <= ?

// 	const filter = filteredField ? { [filteredField]: new RegExp(`^${value}`) } : {}
// 	const sortField = filteredField ? filteredField : 'createdAt'
// 	const doc = await Model.findOne(filter).sort({ [sortField]: -1 }) 

// 	let newNumber = 1;
// 	if (doc) {
// 		const lastNumPart = parseInt(doc[sortField].slice(-numberLength));
// 		newNumber = lastNumPart + 1;
// 	}

// 	// Format final ID: YYYYMMDD + 3-digit number
// 	return `${value}${String(newNumber).padStart(numberLength, "0")}`;
// }


interface GetCustomId {
  Model: Model<any>;
  prefix?: string;                    	// "EMP" or "CUST" etc.
  filteredField?: string;            		// Field to filter by (usually 'customId')
  numberLength?: number;             		// Length of number part (default: 3)
  addValue?: string;                 		// Additional value for filtering
  includeDate?: boolean;            		// Whether to include date in ID
}

export const getCustomId = async ({
  Model,
  prefix = "",                      // Default empty if no prefix
  filteredField = "customId",
  numberLength = 3,
  addValue,
  includeDate = false               // Set to true if you want date prefix
}: GetCustomId): Promise<string> => {
  
  // Build the filter pattern
  let filterPattern = "";
  
  if (includeDate) {
    const today = new Date();
    const datePart = today.toISOString().split("T")[0].replace(/-/g, ""); // YYYYMMDD
    filterPattern = `${datePart}`;
  }
  
  // Add prefix if provided
  if (prefix) {
    filterPattern = includeDate ? `${filterPattern}${prefix}` : prefix;
  }
  
  // Add additional value if provided
  if (addValue) {
    filterPattern += addValue.slice(0, numberLength - 1).toUpperCase();
  }
  
  // If no pattern created, use empty (will get all documents)
  const filter = filterPattern ? { [filteredField]: new RegExp(`^${filterPattern}`) } : {};
  
  // Sort to get the latest ID
  const lastDoc = await Model.findOne(filter).sort({ [filteredField]: -1 });
  
  let newNumber = 1;
  
  if (lastDoc && lastDoc[filteredField]) {
    const lastId = lastDoc[filteredField];
    
    // Extract number part from the end of the ID
    const match = lastId.match(/\d+$/);
    if (match) {
      const lastNum = parseInt(match[0], 10);
      newNumber = lastNum + 1;
    }
  }
  
  // Build final ID
  const numberPart = String(newNumber).padStart(numberLength, "0");
  return `${filterPattern}${numberPart}`;
};

/*
const customId = await getCustomId({
  Model: UserModel,
  prefix: "EMP",
  filteredField: "customId",
  numberLength: 3
});
// Returns: EMP001, EMP002, EMP003...


const customId = await getCustomId({
  Model: UserModel,
  includeDate: true,
  numberLength: 3
});
// Returns: 20241215001, 20241215002...


const customId = await getCustomId({
  Model: UserModel,
  prefix: "EMP",
  includeDate: true,
  numberLength: 3
});
// Returns: EMP20241215001, EMP20241215002...


const customId = await getCustomId({
  Model: ShopModel,
  prefix: "SHP",
  numberLength: 3
});
// Returns: SHP001, SHP002...
*/