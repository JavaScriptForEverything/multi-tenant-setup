// src/routes/moduleGroup.route.ts
import express from "express";
import * as auditController from "@/modules/audit/audit.controller";

// const protectMe = [authMiddleware.protect, authMiddleware.addUserId]


// /api/audits/
export const router = express.Router();

router.route('/')
  .get(auditController.getAll)


router.route('/:auditId')
  .get(auditController.getById)

