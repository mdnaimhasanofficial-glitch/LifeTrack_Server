import { Router } from 'express';
import { authorize, protect } from '../../middlewares/auth.middleware.js';
import {
  createTrainerController,
  getOverview,
  getTrainer,
  getTrainers,
  getUser,
  getUsers,
  updateTrainerController,
  updateTrainerStatusController,
  updateUserRoleController,
  updateUserStatusController,
} from './controller.js';

const router = Router();

// Every admin endpoint requires an authenticated admin account.
router.use(protect, authorize('admin'));

router.get('/overview', getOverview);

router.get('/users', getUsers);
router.get('/users/:id', getUser);
router.patch('/users/:id/status', updateUserStatusController);
router.patch('/users/:id/role', updateUserRoleController);

router.get('/trainers', getTrainers);
router.post('/trainers', createTrainerController);
router.get('/trainers/:id', getTrainer);
router.patch('/trainers/:id', updateTrainerController);
router.patch('/trainers/:id/status', updateTrainerStatusController);

export default router;
