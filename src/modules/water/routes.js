import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { addWater, getHistory, getToday, remove, update } from './controller.js';

const router = Router();

router.use(protect);

router.post('/', addWater);
router.get('/today', getToday);
router.get('/history', getHistory);
router.patch('/:id', update);
router.delete('/:id', remove);

export default router;
