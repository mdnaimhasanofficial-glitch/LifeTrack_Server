import { Router } from 'express';
import { authorize, protect } from '../../middlewares/auth.middleware.js';
import {
  getDashboard,
  getUser,
  getUserExercises,
  getUsers,
} from './controller.js';

const router = Router();

// Every trainer endpoint requires an authenticated, active trainer account.
router.use(protect, authorize('trainer'));

router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.get('/users/:id', getUser);
router.get('/users/:id/exercises', getUserExercises);

export default router;
