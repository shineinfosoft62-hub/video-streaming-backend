import { Router } from 'express';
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
  upload.single('video'),
  uploadVideo
);

router.get('/', getVideos);
router.get('/:id', getVideoById);
router.get('/:id/manifest', getVideoManifest);
router.delete('/:id', deleteVideo);

export default router;
