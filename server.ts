import "dotenv/config";
import app from "./src/app";
import { connectDB } from "./src/config/db";
import { connectCloudinary } from "./src/config/cloudinary";

const PORT = process.env.PORT || 3000;

const start = async () => {
  await connectDB();
  connectCloudinary();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

start().catch(console.error);
