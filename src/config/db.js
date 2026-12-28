import mongoose from 'mongoose';

const DATABASE_STATUS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const CONNECT_OPTIONS = {
  // Keep cold starts and unhealthy deployments from hanging for too long.
  serverSelectionTimeoutMS: 8000,
  // Serverless instances should not open a large pool per instance.
  maxPoolSize: 10,
  // Fail fast instead of buffering queries while the database is unavailable.
  bufferCommands: false,
};

const DATABASE_PING_TIMEOUT_MS = 5000;

// Serverless functions can reuse the same Node.js process between requests.
// Keeping the in-flight connection promise on globalThis lets concurrent
// requests share one connection attempt and avoids opening a new connection
// on every request.
const dbCache = (globalThis.__lifeTrackDbCache ??= { promise: null });

const getMongoUri = () => process.env.MONGODB_URI || process.env.MONGO_URI;

/**
 * Connect to MongoDB using the URI from the environment.
 * Reuses an active connection or an in-flight connection attempt, so it is safe
 * to call from every request in serverless handlers and from local scripts.
 * Throws when the connection fails or is not configured.
 */
export const connectDatabase = async () => {
  // MONGODB_URI is the existing variable; MONGO_URI is accepted as an alias.
  const mongoUri = getMongoUri();

  if (!mongoUri) {
    console.error(
      'MongoDB connection skipped: MONGODB_URI (or MONGO_URI) is not defined.'
    );
    throw new Error('MONGODB_URI is not defined. Add it to your environment variables.');
  }

  // A live connection already exists; reuse it.
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // Another request is already connecting; wait for that same attempt.
  if (dbCache.promise) {
    return dbCache.promise;
  }

  const connectionPromise = mongoose
    .connect(mongoUri, CONNECT_OPTIONS)
    .then(() => {
      const { host, name } = mongoose.connection;
      console.log(`MongoDB connected: ${host}/${name}`);
      return mongoose.connection;
    })
    .catch((error) => {
      console.error(`MongoDB connection failed: ${error.message}`);
      throw error;
    })
    .finally(() => {
      // Clear the in-flight promise once settled. On success the readyState
      // check above handles reuse; on failure the next request can retry.
      if (dbCache.promise === connectionPromise) {
        dbCache.promise = null;
      }
    });

  dbCache.promise = connectionPromise;

  return connectionPromise;
};

/**
 * Close the active MongoDB connection during a local/CLI shutdown.
 * Do not call this from Vercel request handlers; let the cached connection be
 * reused across requests while the function instance stays warm.
 */
export const disconnectDatabase = async () => {
  dbCache.promise = null;

  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  console.log('MongoDB disconnected.');
};

/**
 * Verify that the database is actually reachable by running a ping command.
 * Returns false when disconnected, unresponsive, or when the ping fails.
 */
export const pingDatabase = async () => {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return false;
  }

  let pingTimer;

  try {
    await Promise.race([
      mongoose.connection.db.admin().command({ ping: 1 }),
      new Promise((_, reject) => {
        pingTimer = setTimeout(
          () => reject(new Error('MongoDB ping timed out.')),
          DATABASE_PING_TIMEOUT_MS
        );
        pingTimer.unref?.();
      }),
    ]);
    return true;
  } catch (error) {
    console.error(`MongoDB ping failed: ${error.message}`);
    return false;
  } finally {
    clearTimeout(pingTimer);
  }
};

/**
 * Return a readable version of Mongoose's numeric connection state.
 */
export const getDatabaseStatus = () => {
  return DATABASE_STATUS[mongoose.connection.readyState] ?? 'unknown';
};
