import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import {
  deleteVideo,
  getVideoById,
  getVideoManifest,
  getVideos,
  uploadVideo
} from '../controller/video.controller.js';

const router = Router();

router.post(
  '/',
  protect,
  upload.single('video'),
  uploadVideo
);

router.get('/', getVideos);
router.get('/:id', getVideoById);
router.get('/:id/manifest', getVideoManifest);
router.delete('/:id', protect, deleteVideo);

export default router;
