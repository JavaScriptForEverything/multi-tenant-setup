// import type { RequestHandler } from 'express'
// import { Schema } from 'mongoose'
// import { appError, catchAsync } from '@/shared/errors'
// import { getDatabaseConnection } from '@/infrastructure/database/database'


// type PaymentBody = {
//   accountId: Schema.Types.ObjectId
//   amount: number
//   note: string
//   ref: string
// }


// type ProductBody = {
//   _id: string;
//   mrp: number;
//   itemDiscount: number;
//   discountType: "percent" | "fixed";
//   itemVatRate: number;
//   vatType: "excluded" | "included";
// };

// type RequestedProduct = {
//   productId: string;
//   sellingQty: number;
// };

// type TotalsResult = {
//   itemTotal: number;          // total after discounts but before VAT
//   totalItemDiscount: number;  // total discount applied
//   totalVat: number;           // total VAT
//   grandTotal: number;         // final payable amount
// };

// export function calculateTotals(
//   products: ProductBody[],
//   requestedProducts: RequestedProduct[]
// ): TotalsResult {
//   let itemTotal = 0;
//   let totalVat = 0;
//   let totalItemDiscount = 0;
//   let grandTotal = 0;

//   requestedProducts.forEach((requestedProduct) => {
//     const product = products.find(
//       (p) => p._id.toString() === requestedProduct.productId.toString()
//     );

//     if (product) {
//       const qty = Math.abs(requestedProduct.sellingQty) || 1;

//       // --- Discount Calculation ---
//       let discount = 0;
//       if (product.discountType === "percent") {
//         discount = product.mrp * (product.itemDiscount / 100);
//       } else if (product.discountType === "fixed") {
//         discount = product.itemDiscount;
//       }

//       const netPrice = product.mrp - discount; // after discount
//       totalItemDiscount += discount * qty;

//       // --- VAT Calculation ---
//       let vat = 0;
//       if (product.vatType === "excluded") {
//         vat = netPrice * (product.itemVatRate / 100);
//       } else if (product.vatType === "included") {
//         vat = product.itemVatRate
//           ? netPrice * (product.itemVatRate / (100 + product.itemVatRate))
//           : 0;
//       }

//       totalVat += vat * qty;

//       // --- Totals ---
//       itemTotal += product.mrp * qty;
//       grandTotal += (netPrice + (product.vatType === "excluded" ? vat : 0)) * qty;
//     }
//   });

//   return {
//     itemTotal,
//     totalItemDiscount,
//     totalVat,
//     grandTotal,
//   };
// }





// // export const formatOrderRequestBody: RequestHandler = catchAsync(async (req, res, next) => {

// //   const {
// //     products: requestedProducts,
// //     couponCode = '',
// //     customer: customerId
// //   } = req.body

// //   const databaseConnection = await getDatabaseConnection(req)
// //   const SubdomainUserModel = getSubdomainUserModel(databaseConnection)
// //   // const SubdomainCustomerModel = SubdomainCustomerModel(databaseConnection);
// //   // const SubdomainProductModel = getSubdomainProductModel(databaseConnection);



// //   // snapshot-step-1: User
// //   const customer = await SubdomainCustomerModel.findById(customerId)
// //   if (!customer) return next(appError('no customer found'))



// //   const SubdomainCouponModel = getSubdomainCouponModel(databaseConnection);

// //   // Extract product IDs from the request body
// //   const productIds = requestedProducts.map((item: any) => item.productId)

// //   // Fetch products from the database
// //   const products = await SubdomainProductModel.find({ _id: { $in: productIds } })


// //   const foundProductIds = products.map(product => product._id.toString())




// //   const missingProductIds = productIds.filter((id: string) => !foundProductIds.includes(id?.toString()))
// //   if (missingProductIds.length) return next(appError( `products not found: ${missingProductIds.join(', ')}`))



// //   const now = new Date();
// //   const coupon = await SubdomainCouponModel.findOne({
// //     couponCode,
// //     status: "active",
// //     isDeleted: false,
// //     startingDate: { $lte: now },
// //     expDate: { $gte: now },
// //   });


// //   const { itemTotal, totalItemDiscount, totalVat, grandTotal } = calculateTotals(products, req.body.products)
// //   const subtotal = itemTotal - totalItemDiscount
// //   let couponDiscount = 0

// //   if (coupon) {
// //     const { discountType, discountValue, minimumPurchase, maximumDiscount } = coupon;
// //     if (subtotal >= minimumPurchase) {
// //       if (discountType === "percentage") {
// //         couponDiscount = (subtotal * discountValue) / 100;
// //         if (maximumDiscount && couponDiscount > maximumDiscount) {
// //           couponDiscount = maximumDiscount;
// //         }
// //       } else if (discountType === "fixed") {
// //         couponDiscount = discountValue;
// //       }
// //     }
// //   }


// //   const paymentsAmount = req.body.payments.reduce((total: number, payment: PaymentBody) => total += payment.amount, 0)

// //   const grandTotalWithCouponDiscount = grandTotal - couponDiscount

// //   const billingInfo = {
// //     itemTotal,
// //     totalItemDiscount,
// //     totalVat,
// //     couponDiscount,
// //     grandTotal: grandTotalWithCouponDiscount,
// //     paidAmount: paymentsAmount,
// //   }

// //   req.body = { ...req.body, ...billingInfo }
// //   req.body.invoiceNumber = await generateInvoiceNumber(SubdomainProductModel, 'dha')

// //   const seller = await SubdomainUserModel.findOne({ role: 'admin' })
// //   if (!seller) return next(appError( 'shop-owner not found'))


// //   req.body.seller = seller._id
// //   req.body.items = req.body.products;

// //   next()
// // })