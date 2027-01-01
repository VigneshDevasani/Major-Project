import mongoose from 'mongoose';

/**
 * Connect the backend to MongoDB Atlas using Mongoose.
 * Throws an error if MONGO_URI is missing or the connection fails.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error(
      'MONGO_URI is not defined. Please add your MongoDB Atlas connection string to server/.env.'
    );
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Atlas connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    throw error;
  }
};

export default connectDB;
