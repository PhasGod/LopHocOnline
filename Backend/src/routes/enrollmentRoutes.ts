import { Router } from 'express';
import {
  enrollCourse,
  getMyEnrolledCourses,
  getStudentsInCourse
} from '../controllers/enrollmentController';
import { protect, authorize } from '../middlewares/auth';

const router = Router();

// Tất cả các routes liên quan đến ghi danh đều yêu cầu xác thực đăng nhập
router.use(protect);

// Sinh viên ghi danh vào khóa học (hỗ trợ cả POST /api/enrollments và POST /api/enrollments/:courseId)
router.post('/', authorize('student'), enrollCourse);
router.post('/:courseId', authorize('student'), enrollCourse);

// Sinh viên lấy danh sách các khóa học bản thân đã đăng ký
router.get('/my-courses', authorize('student'), getMyEnrolledCourses);

// Giảng viên hoặc Admin xem danh sách học viên trong một khóa học cụ thể
router.get('/course/:courseId', authorize('teacher', 'admin'), getStudentsInCourse);
router.get('/course/:courseId/students', authorize('teacher', 'admin'), getStudentsInCourse);

export default router;
