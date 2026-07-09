const mongoose = require('mongoose');

/**
 * Connect to MongoDB using the URI from environment variables.
 * Called once when the server starts.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in .env');
  }

  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = connectDB;
