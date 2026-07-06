import express from "express";

import { protect, addUserId } from "@/modules/auth";
import * as customerController from "./customer.controller";

const protectMe = [protect, addUserId]

// /api/customers
export const router = express.Router();

// router.route('/login').post(customerController.login)
// router.route('/logout').get(customerController.logout)

router
	.route('/me') 
	.get(protectMe, customerController.getById)
	.patch(protectMe, customerController.updateById)
  .delete(protectMe, customerController.deleteById)



router.route('/')
	.get(customerController.getAll)
	.post( 
		// protect, 
		// authorize([RoleName.SHOP_OWNER]), 
		protectMe,
		customerController.create
	)

router.route('/:customerId')
	.get(customerController.getById)
	.patch(customerController.updateById)
	.patch( customerController.deleteById)

// router.route('/multiple')
// 	.patch(protect, customerController.createMultipleCustomers);

