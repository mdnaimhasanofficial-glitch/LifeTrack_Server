import { Router } from 'express';
import { connectDatabase, pingDatabase } from '../config/db.js';
import { ensureDatabaseConnection } from '../middlewares/database.middleware.js';
import { sendError, sendSuccess } from '../utils/response.js';
import authRoutes from '../modules/auth/routes.js';
import userRoutes from '../modules/user/routes.js';
import adminRoutes from '../modules/admin/routes.js';
import trainerRoutes from '../modules/trainer/routes.js';
import trainerAssignmentRoutes from '../modules/trainer-assignment/routes.js';
import workoutPlanRoutes from '../modules/workout-plan/routes.js';
import feedbackRoutes from '../modules/feedback/routes.js';
import waterRoutes from '../modules/water/routes.js';
import exerciseRoutes from '../modules/exercise/routes.js';
import sleepRoutes from '../modules/sleep/routes.js';
import dashboardRoutes from '../modules/dashboard/routes.js';

const router = Router();

/**
 * GET /api/health
 * Verifies the API and MongoDB connectivity by connecting if needed and
 * running a ping against the live database.
 */
router.get('/health', async (request, response) => {
  let isDatabaseConnected = false;

  try {
    await connectDatabase();
    isDatabaseConnected = await pingDatabase();
  } catch (error) {
    // The connection error is logged in config/db.js; keep the response generic.
    isDatabaseConnected = false;
  }

  const databaseStatus = isDatabaseConnected ? 'connected' : 'disconnected';

  const healthData = {
    api: 'ok',
    server: 'running',
    database: databaseStatus,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };

  if (!isDatabaseConnected) {
    return sendError(response, {
      statusCode: 503,
      message: 'LifeTrack API is unhealthy.',
      data: healthData,
    });
  }

  return sendSuccess(response, {
    message: 'LifeTrack API is healthy.',
    data: healthData,
  });
});

// Every remaining API route needs a live MongoDB connection. The middleware
// uses the cached connection, so serverless requests do not reconnect each time.
router.use(ensureDatabaseConnection);

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/admin', adminRoutes);
router.use('/trainer', trainerRoutes);
router.use('/trainer-assignments', trainerAssignmentRoutes);
router.use('/workout-plans', workoutPlanRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/water', waterRoutes);
router.use('/exercise', exerciseRoutes);
router.use('/sleep', sleepRoutes);
router.use('/dashboard', dashboardRoutes);

export default router;
