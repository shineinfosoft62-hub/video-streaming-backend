import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import authRoutes from './routes/auth.route.js';
import videoRoutes from './routes/video.route.js';

const app = express();

const dashMimeTypes = {
  '.mpd': 'application/dash+xml',
  '.m4s': 'video/iso.segment',
  '.mp4': 'video/mp4',
  '.m3u8': 'application/vnd.apple.mpegurl',
  '.ts': 'video/mp2t'
};

app.use(
  helmet({
    crossOriginResourcePolicy: false
  })
);

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-refresh-token'
    ],
    exposedHeaders: ['x-access-token']
  })
);
app.use(express.json());

app.use('/auth/user', authRoutes);
app.use('/videos', videoRoutes);
app.use('/uploads', express.static('uploads'));

app.use(
  '/streams',
  express.static('streams', {
    setHeaders: (res, filePath) => {
      const contentType =
        dashMimeTypes[path.extname(filePath)];

      if (contentType) {
        res.setHeader(
          'Content-Type',
          contentType
        );
      }

      res.setHeader(
        'Accept-Ranges',
        'bytes'
      );
      res.setHeader(
        'Cache-Control',
        'no-cache'
      );
    }
  })
);

export default app;
