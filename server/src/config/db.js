import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the connection string from environment variables.
 * This function is called once when the server starts.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    // Exit the process with failure so we notice the problem immediately
    process.exit(1);
  }
};

export default connectDB;
