import multer from 'multer';
import fs from 'fs';

const uploadDir = './uploads';

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({

  destination: uploadDir,

  filename: (req, file, cb) => {

    cb(
      null,
      Date.now() + '-' + file.originalname
    );
  }
});

export const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
      return;
    }

    cb(new Error('Only video files are allowed'));
  }
});
