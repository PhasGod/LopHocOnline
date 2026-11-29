import { Router } from 'express';
import {
  getAdminStats,
  getAllUsers,
  createUserByAdmin,
  updateUserByAdmin,
  deleteUserByAdmin,
  toggleBlockUser,
  createCategory,
  getCategories,
  updateCategory,
  deleteCategory,
  getAdminCourses,
  updateCourseByAdmin,
  getAdminEnrollments,
  adminEnrollStudent,
  approveEnrollment,
  deleteEnrollmentByAdmin,
} from '../controllers/adminController';
import { protect, authorize } from '../middlewares/auth';

const router = Router();

// Gắn middleware protect và authorize('admin') cho toàn bộ các endpoints quản trị
router.use(protect, authorize('admin'));

// Thống kê tổng quan
router.get('/stats', getAdminStats);

// Quản lý người dùng
router.route('/users').get(getAllUsers).post(createUserByAdmin);
router.route('/users/:id').put(updateUserByAdmin).delete(deleteUserByAdmin);
router.route('/users/:id/block').patch(toggleBlockUser);

// Quản lý danh mục khóa học
router.route('/categories').get(getCategories).post(createCategory);
router.route('/categories/:id').put(updateCategory).delete(deleteCategory);

// Quản lý khóa học & ghi danh
router.route('/courses').get(getAdminCourses);
router.route('/courses/:id').put(updateCourseByAdmin);
router.route('/courses/:courseId/enrollments').post(adminEnrollStudent);

router.route('/enrollments').get(getAdminEnrollments);
router.route('/enrollments/:id/approve').patch(approveEnrollment);
router.route('/enrollments/:id').delete(deleteEnrollmentByAdmin);

export default router;
