import { Router } from 'express';
import { authorize, protect } from '../../middlewares/auth.middleware.js';
import { create, getOne, list } from './controller.js';

const router = Router();

router.use(protect);

router.get('/', list);
router.get('/:id', getOne);
router.post('/', authorize('trainer'), create);

export default router;
