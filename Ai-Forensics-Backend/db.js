import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is not set in environment variables');
    }

    // Ensure connection string has proper format
    let mongoUri = process.env.MONGO_URI.trim();
    
    // Add query parameters if not present (for MongoDB Atlas)
    if (mongoUri.startsWith('mongodb+srv://') && !mongoUri.includes('?')) {
      mongoUri += '?retryWrites=true&w=majority';
    }

    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 20000,
    });
    console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
    console.log(`📊 Database: ${mongoose.connection.name}`);
    
    // Add connection event handlers
    mongoose.connection.on("connected", () => {
      console.log("✅ Mongoose connected successfully");
    });
    mongoose.connection.on("error", (err) => {
      console.error("❌ Mongoose connection error:", err);
    });
    mongoose.connection.on("disconnected", () => {
      console.warn("⚠️ MongoDB disconnected");
    });
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    
    // Provide helpful diagnostics
    if (error.message.includes('ENODATA') || error.message.includes('querySrv')) {
      console.error('\n💡 DNS Resolution Error - Possible fixes:');
      console.error('   1. Verify cluster exists in MongoDB Atlas');
      console.error('   2. Check cluster name in connection string');
      console.error('   3. Ensure network allows MongoDB Atlas connections');
      console.error('   4. Try adding your IP to MongoDB Atlas Network Access');
    }
    
    process.exit(1);
  }
};

export { connectDB, mongoose }; // Export both connectDB and mongoose instance
