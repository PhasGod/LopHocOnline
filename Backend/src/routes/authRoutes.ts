import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController';
import { protect } from '../middlewares/auth';

const router = Router();

// Routes công khai
router.post('/register', register);
router.post('/login', login);

// Route yêu cầu xác thực JWT Bearer Token
router.get('/me', protect, getMe);

export default router;
