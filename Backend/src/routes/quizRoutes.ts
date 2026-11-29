import { Router } from 'express';
import {
  createQuiz,
  getQuizzesByCourse,
  getQuizById,
  updateQuiz,
  deleteQuiz,
  submitQuiz,
  getMyQuizAttempts,
  getQuizAttemptsForTeacher,
} from '../controllers/quizController';
import { protect, authorize } from '../middlewares/auth';

const router = Router();

// Tạo mới & lấy danh sách Quiz theo khóa học
router
  .route('/course/:courseId')
  .post(protect, authorize('teacher', 'admin'), createQuiz)
  .get(protect, getQuizzesByCourse);

// Sinh viên nộp bài làm Quiz
router
  .route('/:quizId/submit')
  .post(protect, authorize('student'), submitQuiz);

// Sinh viên xem lịch sử các lần làm Quiz của mình
router
  .route('/:quizId/my-attempts')
  .get(protect, authorize('student'), getMyQuizAttempts);

// Giảng viên hoặc Admin xem danh sách kết quả làm Quiz của sinh viên
router
  .route('/:quizId/attempts')
  .get(protect, authorize('teacher', 'admin'), getQuizAttemptsForTeacher);

// Chi tiết, cập nhật và xóa Quiz theo ID
router
  .route('/:id')
  .get(protect, getQuizById)
  .put(protect, authorize('teacher', 'admin'), updateQuiz)
  .delete(protect, authorize('teacher', 'admin'), deleteQuiz);

export default router;
