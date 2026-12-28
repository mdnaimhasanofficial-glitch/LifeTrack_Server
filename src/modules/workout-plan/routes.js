import { Router } from 'express';
import { authorize, protect } from '../../middlewares/auth.middleware.js';
import {
  complete,
  create,
  getOne,
  list,
  remove,
  update,
} from './controller.js';

const router = Router();

router.use(protect);

router.get('/', list);
router.get('/:id', getOne);
router.post('/', authorize('admin', 'trainer'), create);
router.patch('/:id/complete', authorize('user'), complete);
router.patch('/:id', authorize('admin', 'trainer'), update);
router.delete('/:id', authorize('admin', 'trainer'), remove);

export default router;
