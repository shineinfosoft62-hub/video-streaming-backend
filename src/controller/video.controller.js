import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import ffmpegPath from 'ffmpeg-static';
import Video from '../models/video.model.js';
import { renditions } from '../constant/videoconstant.js';

const uploadDir = path.resolve('uploads');
const thumbnailDir = path.join(uploadDir, 'thumbnails');
const streamDir = path.resolve('streams');

const ensureDirectory = (directory) => {
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, {
      recursive: true
    });
  }
};

const getVideoKey = (filename) => {
  return path.parse(filename).name.replace(
    /[^a-zA-Z0-9-_]/g,
    '-'
  );
};

const removePath = (targetPath) => {
  if (fs.existsSync(targetPath)) {
    fs.rmSync(targetPath, {
      recursive: true,
      force: true
    });
  }
};

const createDashManifest = (
  inputPath,
  outputDirectory
) => {
  ensureDirectory(outputDirectory);

  const splitLabels = renditions
    .map((rendition) => `[v${rendition.height}in]`)
    .join('');

  const scaleFilters = renditions
    .map((rendition) => {
      return `[v${rendition.height}in]scale=w=${rendition.width}:h=${rendition.height}:force_original_aspect_ratio=decrease,pad=${rendition.width}:${rendition.height}:(ow-iw)/2:(oh-ih)/2[v${rendition.height}]`;
    })
    .join(';');

  const filterComplex = `[0:v]split=${renditions.length}${splitLabels};${scaleFilters}`;
  const outputPath = path.join(
    outputDirectory,
    'manifest.mpd'
  );

  return new Promise((resolve, reject) => {
    const ffmpegArgs = [
      '-y',
      '-i',
      path.resolve(inputPath),
        '-filter_complex',
        filterComplex,
        ...renditions.flatMap((rendition) => [
          '-map',
          `[v${rendition.height}]`
        ]),
        '-map',
        '0:a?',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-g',
        '48',
        '-keyint_min',
        '48',
        '-sc_threshold',
        '0',
        ...renditions.flatMap((rendition, index) => [
          `-b:v:${index}`,
          rendition.bitrate,
          `-maxrate:v:${index}`,
          rendition.maxrate,
          `-bufsize:v:${index}`,
          rendition.bufsize
        ]),
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-ac',
        '2',
        '-ar',
        '48000',
        '-f',
        'dash',
        '-seg_duration',
        '4',
        '-use_template',
        '1',
        '-use_timeline',
        '1',
        '-init_seg_name',
        'init-stream$RepresentationID$.m4s',
        '-media_seg_name',
        'chunk-stream$RepresentationID$-$Number%05d$.m4s',
        'manifest.mpd'
    ];

    const ffmpegProcess = spawn(
      ffmpegPath,
      ffmpegArgs,
      {
        cwd: outputDirectory
      }
    );

    let stderr = '';

    ffmpegProcess.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    ffmpegProcess.on('error', reject);

    ffmpegProcess.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath);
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

const createVideoThumbnail = (
  inputPath,
  outputPath
) => {
  ensureDirectory(path.dirname(outputPath));

  return new Promise((resolve, reject) => {
    const ffmpegArgs = [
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
    ];

    const ffmpegProcess = spawn(
      ffmpegPath,
      ffmpegArgs
    );

    let stderr = '';

    ffmpegProcess.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    ffmpegProcess.on('error', reject);

    ffmpegProcess.on('close', (code) => {
      if (code === 0) {
        resolve(outputPath);
        return;
      }

      reject(
        new Error(
          stderr || `ffmpeg thumbnail exited with code ${code}`
        )
      );
    });
  });
};

export const uploadVideo = async (req, res) => {
  const uploadedFile = req.file;

  if (!uploadedFile) {
    return res.status(400).json({
      message: 'Video file is required'
    });
  }

  const videoKey = getVideoKey(uploadedFile.filename);
  const videoStreamDir = path.join(streamDir, videoKey);
  const thumbnailFilename = `${videoKey}.jpg`;
  const thumbnailPath = path.join(
    thumbnailDir,
    thumbnailFilename
  );
  const thumbnailUrl = `/uploads/thumbnails/${thumbnailFilename}`;
  const manifestUrl = `/streams/${videoKey}/manifest.mpd`;

  try {
    ensureDirectory(uploadDir);
    ensureDirectory(thumbnailDir);
    ensureDirectory(streamDir);
    removePath(videoStreamDir);

    await createDashManifest(
      uploadedFile.path,
      videoStreamDir
    );
    await createVideoThumbnail(
      uploadedFile.path,
      thumbnailPath
    );

    const video = await Video.create({
      title:
        req.body.title ||
        path.parse(uploadedFile.originalname).name,
      description: req.body.description || '',
      originalVideo: `/uploads/${uploadedFile.filename}`,
      thumbnailUrl,
      manifestUrl,
      qualities: renditions.map((rendition) => ({
        label: rendition.label,
        height: rendition.height
      })),
      size: uploadedFile.size
    });

    return res.status(201).json({
      message: 'Video uploaded and processed',
      video
    });
  } catch (error) {
    removePath(videoStreamDir);

    return res.status(500).json({
      message: 'Failed to process video',
      error: error.message
    });
  }
};

export const getVideos = async (req, res) => {
  try {
    const videos = await Video.find({
      isdeleted: false
    }).sort({
      createdAt: -1
    });

    return res.status(200).json({
      videos
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to fetch videos',
      error: error.message
    });
  }
};

export const getVideoById = async (req, res) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      isdeleted: false
    });

    if (!video) {
      return res.status(404).json({
        message: 'Video not found'
      });
    }

    return res.status(200).json({
      video
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to fetch video',
      error: error.message
    });
  }
};

export const getVideoManifest = async (req, res) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      isdeleted: false
    });

    if (!video) {
      return res.status(404).json({
        message: 'Video not found'
      });
    }

    return res.redirect(video.manifestUrl);
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to open stream',
      error: error.message
    });
  }
};

export const deleteVideo = async (req, res) => {
  try {
    const video = await Video.findOne({
      _id: req.params.id,
      isdeleted: false
    });

    if (!video) {
      return res.status(404).json({
        message: 'Video not found'
      });
    }

    video.isdeleted = true;
    video.deletedAt = new Date();
    await video.save();

    return res.status(200).json({
      message: 'Video deleted'
    });
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to delete video',
      error: error.message
    });
  }
};
