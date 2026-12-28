import mongoose from 'mongoose';

const DATABASE_STATUS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connect to MongoDB using the URI from the environment.
 * Throws when the connection fails so the server can stop cleanly.
 */
export const connectDatabase = async () => {
  // MONGODB_URI is the existing variable; MONGO_URI is accepted as an alias.
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined. Add it to your .env file.');
  }

  try {
    const connection = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(
      `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
    );
    return connection;
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    throw error;
  }
};

/**
 * Close the active MongoDB connection during a graceful shutdown.
 */
export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  console.log('MongoDB disconnected.');
};

/**
 * Return a readable version of Mongoose's numeric connection state.
 */
export const getDatabaseStatus = () => {
  return DATABASE_STATUS[mongoose.connection.readyState] ?? 'unknown';
};
