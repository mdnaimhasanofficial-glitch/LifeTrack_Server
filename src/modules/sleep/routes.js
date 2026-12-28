import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import {
  addSleep,
  getHistory,
  getLatest,
  getSleepRecords,
  remove,
  update,
} from './controller.js';

const router = Router();

router.use(protect);

router.post('/', addSleep);
router.get('/', getSleepRecords);
router.get('/latest', getLatest);
router.get('/history', getHistory);
router.patch('/:id', update);
router.delete('/:id', remove);

export default router;
