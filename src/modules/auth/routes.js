import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { getMe, login, logout, register } from './controller.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/logout', logout);

export default router;
