import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema({

  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  originalVideo: {
    type: String,
    required: true
  },
  thumbnailUrl: {
    type: String,
    default: ''
  },
  manifestUrl: {
    type: String,
    required: true
  },
  qualities: [
    {
      label: {
        type: String,
        required: true
      },
      height: {
        type: Number,
        required: true
      }
    }
  ],
  size: {
    type: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  isdeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    default: null,
    type: Date
  }
}, {

  timestamps: true
});

const Video = mongoose.model(
  'Video',
  videoSchema
);

export default Video;
