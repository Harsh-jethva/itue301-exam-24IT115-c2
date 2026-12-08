const mongoose = require('mongoose');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 1500;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  // Reuse existing active connection to avoid duplicate connections
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      await mongoose.connect(uri, {
        family: 4,
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      });
      console.log(`MongoDB connected: ${mongoose.connection.host}`);
      return mongoose.connection;
    } catch (err) {
      lastError = err;
      console.warn(
        `MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed: ${err.message}`
      );
      if (attempt < MAX_RETRIES) {
        await wait(RETRY_DELAY_MS);
      }
    }
  }

  throw lastError;
}

module.exports = connectDB;
