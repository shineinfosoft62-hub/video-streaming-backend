import { Router } from 'express';
import multer from 'multer';
import {
  logout,
  refreshToken,
  signin,
  signup
} from '../controller/auth.controller.js';

const router = Router();
const formData = multer();

router.post('/signup', formData.none(), signup);
router.post('/signin', formData.none(), signin);
router.post('/refresh-token', formData.none(), refreshToken);
router.post('/logout', formData.none(), logout);

export default router;
