import { Router } from 'express';
import { authorize, protect } from '../../middlewares/auth.middleware.js';
import {
  createAssignment,
  deactivate,
  listAssignments,
} from './controller.js';

const router = Router();

// Trainer assignments are managed by admins only.
router.use(protect, authorize('admin'));

router.get('/', listAssignments);
router.post('/', createAssignment);
router.patch('/:id/deactivate', deactivate);

export default router;
