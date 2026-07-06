// src/routes/file.route.ts
import { Router } from 'express'
import { getUserFile } from '@/infrastructure/storage/local/localFile.controller'


// => /upload/*
export const router = Router()


// router.get('/*', fileController.getUserFile) 			// => invalid in v5
router.get(/.*/, getUserFile) 					// method-1: 		const path = req.params.path;  // e.g. 'avatars/user1.png'


