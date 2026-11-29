import { Router } from 'express';
import {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  addMaterial,
  getCourseCategories
} from '../controllers/courseController';
import {
  getStudentsInCourse,
  enrollCourse
} from '../controllers/enrollmentController';
import { protect, authorize, optionalProtect } from '../middlewares/auth';

const router = Router();

// Route danh mục khóa học (đặt trước route /:id)
router.get('/categories', getCourseCategories);

// Routes danh sách và tạo khóa học mới
router
  .route('/')
  .get(getAllCourses)
  .post(protect, authorize('teacher', 'admin'), createCourse);

// Routes chi tiết, cập nhật và xóa khóa học
router
  .route('/:id')
  .get(optionalProtect, getCourseById)
  .put(protect, authorize('teacher', 'admin'), updateCourse)
  .delete(protect, authorize('teacher', 'admin'), deleteCourse);

// Route thêm bài học/tài liệu mới vào khóa học
router
  .route('/:id/materials')
  .post(protect, authorize('teacher', 'admin'), addMaterial);

// Route xem danh sách sinh viên ghi danh vào khóa học
router
  .route('/:id/students')
  .get(protect, authorize('teacher', 'admin'), getStudentsInCourse);

// Route ghi danh nhanh qua course ID
router
  .route('/:id/enroll')
  .post(protect, authorize('student'), enrollCourse);

export default router;
