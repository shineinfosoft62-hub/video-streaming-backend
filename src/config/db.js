import mongoose from 'mongoose';

const getMongoUri = () => {
  const mongoUri =
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    process.env.DATABASE_URL;

  if (!mongoUri) {
    throw new Error(
      'MongoDB connection string is missing. Set MONGO_URI in your environment variables.'
    );
  }

  const isHostedDeploy =
    process.env.RENDER ||
    process.env.NODE_ENV === 'production';

  if (
    isHostedDeploy &&
    /mongodb:\/\/(localhost|127\.0\.0\.1|\[?::1\]?)/i.test(mongoUri)
  ) {
    throw new Error(
      'MONGO_URI points to localhost. Use a hosted MongoDB connection string, such as MongoDB Atlas, for deployment.'
    );
  }

  return mongoUri;
};

export const connectDB = async () => {
  try {
    await mongoose.connect(getMongoUri());

    const { host, name } = mongoose.connection;
    console.log(`MongoDB Connected: ${host}/${name}`);
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
};
