import mongoose from "mongoose"; 

export const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error("MONGO_URI is not defined in environment variables");
    }

    await mongoose.connect(mongoURI);

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    // Let the HTTP server stay alive while the database is temporarily
    // unavailable. The bootstrap retries the connection and health checks
    // remain not-ready until MongoDB and startup tasks are complete.
    throw error;
  }
};
