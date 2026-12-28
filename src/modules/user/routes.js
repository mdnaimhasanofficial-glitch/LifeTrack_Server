import { Router } from 'express';
import multer from 'multer';
import { protect } from '../../middlewares/auth.middleware.js';
import { AppError } from '../../utils/app-error.js';
import { getMe, getMyTrainer, updateMe, updateProfileImage } from './controller.js';

const router = Router();

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (request, file, callback) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return callback(new AppError('Only JPG, PNG, and WebP images are allowed.', 400));
    }

    return callback(null, true);
  },
});

const uploadSingleImage = (request, response, next) => {
  upload.single('image')(request, response, (error) => {
    if (error) {
      return next(error);
    }

    if (!request.file) {
      return next(new AppError('Please select an image to upload.', 400));
    }

    return next();
  });
};

router.use(protect);

router.get('/me', getMe);
router.get('/me/trainer', getMyTrainer);
router.patch('/me', updateMe);
router.patch('/me/profile-image', uploadSingleImage, updateProfileImage);

export default router;
