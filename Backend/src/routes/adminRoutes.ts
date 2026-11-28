import { Router } from 'express';
import {
  getAllUsers,
  toggleBlockUser,
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory
} from '../controllers/adminController';
import { protect, authorize } from '../middlewares/auth';

const router = Router();

// Gắn middleware protect và authorize('admin') cho toàn bộ các endpoints quản trị
router.use(protect, authorize('admin'));

// Quản lý người dùng
router.route('/users').get(getAllUsers);
router.route('/users/:id/block').patch(toggleBlockUser);

// Quản lý danh mục khóa học
router
  .route('/categories')
  .get(getCategories)
  .post(createCategory);

router
  .route('/categories/:id')
  .put(updateCategory)
  .delete(deleteCategory);

export default router;
