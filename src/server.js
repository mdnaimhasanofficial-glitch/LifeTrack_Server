import 'dotenv/config';
import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    // Do not accept traffic until MongoDB is connected.
    await connectDatabase();

    const server = app.listen(PORT, () => {
      console.log(`LifeTrack API is running on http://localhost:${PORT}`);
    });

    server.on('error', (error) => {
      console.error(`Server failed to start: ${error.message}`);
      process.exit(1);
    });

    // let isShuttingDown = false;

    // const shutdown = (signal) => {
    //   if (isShuttingDown) {
    //     return;
    //   }

    //   isShuttingDown = true;
    //   console.log(`\n${signal} received. Shutting down gracefully...`);

    //   server.close(async (error) => {
    //     try {
    //       if (error) {
    //         throw error;
    //       }

    //       await disconnectDatabase();
    //       process.exit(0);
    //     } catch (shutdownError) {
    //       console.error(`Graceful shutdown failed: ${shutdownError.message}`);
    //       process.exit(1);
    //     }
    //   });
    // };

    // process.on('SIGINT', () => shutdown('SIGINT'));
    // process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error(`Failed to start LifeTrack API: ${error.message}`);
    process.exit(1);
  }
};

startServer();
