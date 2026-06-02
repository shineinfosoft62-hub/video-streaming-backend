import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import ffmpegPath from 'ffmpeg-static';
import { connectDB } from '../src/config/db.js';
import Video from '../src/models/video.model.js';
import mongoose from 'mongoose';

dotenv.config();

const uploadDir = path.resolve('uploads');
const thumbnailDir = path.join(uploadDir, 'thumbnails');

const ensureDirectory = (directory) => {
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, {
      recursive: true
    });
  }
};

const createThumbnail = (inputPath, outputPath) => {
  ensureDirectory(path.dirname(outputPath));

  return new Promise((resolve, reject) => {
    const ffmpegProcess = spawn(ffmpegPath, [
      '-y',
      '-ss',
      '00:00:01',
      '-i',
      path.resolve(inputPath),
      '-frames:v',
      '1',
      '-vf',
      'scale=640:-1',
      '-q:v',
      '2',
      outputPath
    ]);

    let stderr = '';

    ffmpegProcess.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    ffmpegProcess.on('error', reject);

    ffmpegProcess.on('close', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(
        new Error(
          stderr || `ffmpeg exited with code ${code}`
        )
      );
    });
  });
};

const generateThumbnails = async () => {
  await connectDB();
  ensureDirectory(thumbnailDir);

  const videos = await Video.find({
    isdeleted: false
  });

  for (const video of videos) {
    if (!video.originalVideo) {
      continue;
    }

    const originalPath = path.join(
      process.cwd(),
      video.originalVideo.replace(/^\//, '')
    );

    if (!fs.existsSync(originalPath)) {
      console.warn(
        `Skipped ${video.title}: original file missing`
      );
      continue;
    }

    const videoKey = path.parse(
      path.basename(video.originalVideo)
    ).name.replace(/[^a-zA-Z0-9-_]/g, '-');
    const thumbnailFilename = `${videoKey}.jpg`;
    const thumbnailPath = path.join(
      thumbnailDir,
      thumbnailFilename
    );
    const thumbnailUrl = `/uploads/thumbnails/${thumbnailFilename}`;

    await createThumbnail(originalPath, thumbnailPath);

    video.thumbnailUrl = thumbnailUrl;
    await video.save();

    console.log(`Generated thumbnail for ${video.title}`);
  }

  await mongoose.disconnect();
};

generateThumbnails().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
