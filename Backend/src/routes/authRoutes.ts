import { Router } from 'express';
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
} from '../controllers/authController';
import { protect } from '../middlewares/auth';

const router = Router();

// Routes công khai
router.post('/register', register);
router.post('/login', login);

// Routes yêu cầu xác thực JWT Bearer Token
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);

export default router;
