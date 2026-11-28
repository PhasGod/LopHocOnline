import { Router } from 'express';
import {
  createAssignment,
  getAssignmentsByCourse,
  submitAssignment,
  getSubmissionsByAssignment,
  gradeSubmission,
  getAssignmentById,
  getMySubmission
} from '../controllers/assignmentController';
import { protect, authorize } from '../middlewares/auth';

const router = Router();

// Routes liên quan đến bài tập theo khóa học
router
  .route('/course/:courseId')
  .post(protect, authorize('teacher', 'admin'), createAssignment)
  .get(protect, getAssignmentsByCourse);

// Sinh viên lấy bài nộp của chính mình cho bài tập
router
  .route('/:assignmentId/my-submission')
  .get(protect, authorize('student'), getMySubmission);

// Sinh viên nộp bài tập
router
  .route('/:assignmentId/submit')
  .post(protect, authorize('student'), submitAssignment);

// Giảng viên hoặc Admin xem danh sách bài nộp của một bài tập
router
  .route('/:assignmentId/submissions')
  .get(protect, authorize('teacher', 'admin'), getSubmissionsByAssignment);

// Giảng viên hoặc Admin chấm điểm bài nộp
router
  .route('/submissions/:submissionId/grade')
  .put(protect, authorize('teacher', 'admin'), gradeSubmission);

// Xem chi tiết bài tập theo ID
router
  .route('/:id')
  .get(protect, getAssignmentById);

export default router;
