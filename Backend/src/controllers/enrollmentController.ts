import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import Enrollment from '../models/Enrollment';
import Course from '../models/Course';
import Assignment from '../models/Assignment';
import Submission from '../models/Submission';
import Quiz from '../models/Quiz';
import QuizAttempt from '../models/QuizAttempt';
import ErrorResponse from '../utils/errorResponse';
import { isAssignmentPassed } from '../utils/gradeScale';
import {
  computeCourseProgressForEnrollments,
  computeProgressForStudentEnrollments,
  syncEnrollmentProgress,
} from '../utils/progressHelper';

/**
 * @desc    Ghi danh vào một khóa học (dành cho student)
 * @route   POST /api/enrollments hoặc POST /api/courses/:courseId/enroll
 * @access  Private (Student)
 */
export const enrollCourse = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const courseId = req.body.courseId || req.params.courseId;

    if (!courseId) {
      return next(new ErrorResponse('Vui lòng cung cấp mã khóa học (courseId)', 400));
    }

    // Kiểm tra xem khóa học có tồn tại trong hệ thống hay không
    const course = await Course.findById(courseId);
    if (!course) {
      return next(
        new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404)
      );
    }

    // Kiểm tra nếu sinh viên đã gửi yêu cầu hoặc đã ghi danh vào khóa học này rồi
    const existingEnrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId
    });

    if (existingEnrollment) {
      if (existingEnrollment.approvalStatus === 'pending') {
        return next(
          new ErrorResponse(
            'Bạn đã gửi yêu cầu đăng ký khóa học này và đang chờ Admin phê duyệt',
            400
          )
        );
      }
      return next(
        new ErrorResponse('Bạn đã ghi danh vào khóa học này rồi', 400)
      );
    }

    // Tạo bản ghi ghi danh mới ở trạng thái chờ Admin phê duyệt (pending)
    const enrollment = await Enrollment.create({
      student: req.user._id,
      course: courseId,
      approvalStatus: 'pending',
      enrolledAt: new Date()
    });

    const populatedEnrollment = await Enrollment.findById(enrollment._id)
      .populate('student', 'name email avatar')
      .populate({
        path: 'course',
        populate: [
          { path: 'teacher', select: 'name email' },
          { path: 'category', select: 'name description' }
        ]
      });

    res.status(201).json({
      success: true,
      message: 'Đã gửi yêu cầu đăng ký khóa học, vui lòng chờ Admin phê duyệt',
      data: populatedEnrollment || enrollment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy danh sách toàn bộ các khóa học mà sinh viên đang đăng nhập đã ghi danh
 * @route   GET /api/enrollments/my-courses
 * @access  Private (Student)
 */
export const getMyEnrolledCourses = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    // Lấy toàn bộ các lượt ghi danh của sinh viên hiện tại, populate chi tiết khóa học
    const enrollments = await Enrollment.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'teacher', select: 'name email' },
          { path: 'category', select: 'name description' }
        ]
      })
      .sort({ enrolledAt: -1 });

    const validEnrollments = enrollments.filter((e) => Boolean(e.course));
    const approvedList = validEnrollments.filter(
      (e) => e.approvalStatus !== 'pending'
    );
    const summaries = await computeProgressForStudentEnrollments(
      req.user._id.toString(),
      approvedList
    );

    const summaryById = new Map<string, (typeof summaries)[number]>();
    approvedList.forEach((e, idx) => {
      summaryById.set(e._id.toString(), summaries[idx]);
    });

    const data = validEnrollments.map((enrollment) => ({
      ...enrollment.toObject(),
      approvalStatus: enrollment.approvalStatus || 'approved',
      progress: summaryById.get(enrollment._id.toString()),
    }));

    res.status(200).json({
      success: true,
      count: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy danh sách các sinh viên đã đăng ký vào một khóa học (dành cho teacher sở hữu hoặc admin)
 * @route   GET /api/enrollments/course/:courseId hoặc GET /api/courses/:id/students
 * @access  Private (Teacher owner, Admin)
 */
export const getStudentsInCourse = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const rawCourseId = req.params.courseId || req.params.id;
    const courseId = Array.isArray(rawCourseId) ? rawCourseId[0] : rawCourseId;

    if (!courseId) {
      return next(new ErrorResponse('Vui lòng cung cấp mã khóa học', 400));
    }

    const course = await Course.findById(courseId);
    if (!course) {
      return next(
        new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404)
      );
    }

    // Kiểm tra xem người thực hiện có phải là giảng viên sở hữu hoặc admin
    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse(
          'Bạn không có quyền xem danh sách sinh viên của khóa học này',
          403
        )
      );
    }

    // Lấy danh sách ghi danh đã được duyệt và populate thông tin sinh viên
    const enrollments = await Enrollment.find({
      course: courseId,
      approvalStatus: { $ne: 'pending' },
    })
      .populate('student', 'name email avatar role')
      .sort({ enrolledAt: -1 });

    const summaries = await computeCourseProgressForEnrollments(
      courseId,
      enrollments
    );

    const data = enrollments.map((enrollment, idx) => ({
      ...enrollment.toObject(),
      progress: summaries[idx]
    }));

    res.status(200).json({
      success: true,
      count: data.length,
      data
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Học viên đánh dấu hoàn thành / bỏ hoàn thành một bài học (material)
 * @route   PATCH /api/enrollments/course/:courseId/materials/:materialId
 * @access  Private (Student)
 */
export const toggleMaterialCompletion = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const courseId = String(req.params.courseId);
    const materialId = String(req.params.materialId);

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId
    });

    if (!enrollment) {
      return next(
        new ErrorResponse('Bạn chưa ghi danh vào khóa học này', 403)
      );
    }

    if (enrollment.approvalStatus === 'pending') {
      return next(
        new ErrorResponse('Yêu cầu ghi danh của bạn đang chờ Admin phê duyệt', 403)
      );
    }

    const course = await Course.findById(courseId).select('materials');
    if (!course) {
      return next(
        new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404)
      );
    }

    const materialExists = (course.materials || []).some(
      (m) => m._id && m._id.toString() === materialId
    );
    if (!materialExists) {
      return next(
        new ErrorResponse('Không tìm thấy bài học trong khóa học này', 404)
      );
    }

    const currentIds = (enrollment.completedMaterials || []).map((id) =>
      id.toString()
    );
    const currentlyCompleted = currentIds.includes(materialId);
    const desiredCompleted =
      typeof req.body?.completed === 'boolean'
        ? req.body.completed
        : !currentlyCompleted;

    if (desiredCompleted && !currentlyCompleted) {
      enrollment.completedMaterials.push(new Types.ObjectId(materialId));
    } else if (!desiredCompleted && currentlyCompleted) {
      enrollment.completedMaterials = enrollment.completedMaterials.filter(
        (id) => id.toString() !== materialId
      );
    }

    await enrollment.save();

    const progress = await syncEnrollmentProgress(
      req.user._id.toString(),
      courseId
    );

    res.status(200).json({
      success: true,
      message: desiredCompleted
        ? 'Đã đánh dấu hoàn thành bài học'
        : 'Đã bỏ đánh dấu hoàn thành bài học',
      data: {
        ...enrollment.toObject(),
        progress
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Học viên lấy tiến độ học tập chi tiết của bản thân trong một khóa học
 * @route   GET /api/enrollments/course/:courseId/progress
 * @access  Private (Student)
 */
export const getCourseProgress = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const courseId = String(req.params.courseId);
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId
    });

    if (!enrollment) {
      return next(
        new ErrorResponse('Bạn chưa ghi danh vào khóa học này', 403)
      );
    }

    if (enrollment.approvalStatus === 'pending') {
      return next(
        new ErrorResponse('Yêu cầu ghi danh của bạn đang chờ Admin phê duyệt', 403)
      );
    }

    const progress = await syncEnrollmentProgress(
      req.user._id.toString(),
      courseId
    );

    res.status(200).json({
      success: true,
      data: {
        ...enrollment.toObject(),
        progress
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Học viên lấy dữ liệu tổng hợp cho Dashboard & Calendar (khóa học, To-Do, lịch hạn nộp, điểm mới)
 * @route   GET /api/enrollments/student-overview
 * @access  Private (Student)
 */
export const getStudentOverview = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const enrollments = await Enrollment.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: [
          { path: 'teacher', select: 'name email' },
          { path: 'category', select: 'name description' },
        ],
      })
      .sort({ enrolledAt: -1 });

    const allValidEnrollments = enrollments.filter((e) => Boolean(e.course));
    const validEnrollments = allValidEnrollments.filter(
      (e) => e.approvalStatus !== 'pending'
    );
    const pendingEnrollments = allValidEnrollments
      .filter((e) => e.approvalStatus === 'pending')
      .map((e) => ({
        ...e.toObject(),
        approvalStatus: 'pending' as const,
      }));

    const summaries = await computeProgressForStudentEnrollments(
      req.user._id.toString(),
      validEnrollments
    );

    const enrichedEnrollments = validEnrollments.map((enrollment, idx) => ({
      ...enrollment.toObject(),
      approvalStatus: 'approved' as const,
      progress: summaries[idx],
    }));

    const courseIds = validEnrollments.map((e) => {
      const c = e.course as unknown as { _id: Types.ObjectId };
      return c._id;
    });

    const courseTitleMap = new Map<string, string>();
    for (const e of validEnrollments) {
      const c = e.course as unknown as { _id: Types.ObjectId; title: string };
      courseTitleMap.set(c._id.toString(), c.title);
    }

    const [assignments, quizzes] = await Promise.all([
      courseIds.length > 0
        ? Assignment.find({
            course: { $in: courseIds },
            visibility: { $ne: 'private' },
          }).sort({ dueDate: 1 })
        : Promise.resolve([]),
      courseIds.length > 0
        ? Quiz.find({
            course: { $in: courseIds },
            visibility: { $ne: 'private' },
          }).sort({ dueDate: 1 })
        : Promise.resolve([]),
    ]);

    const assignmentIds = assignments.map((a) => a._id);
    const quizIds = quizzes.map((q) => q._id);

    const [submissions, quizAttempts] = await Promise.all([
      assignmentIds.length > 0
        ? Submission.find({
            assignment: { $in: assignmentIds },
            student: req.user._id,
          }).sort({ updatedAt: -1 })
        : Promise.resolve([]),
      quizIds.length > 0
        ? QuizAttempt.find({
            quiz: { $in: quizIds },
            student: req.user._id,
          }).sort({ submittedAt: -1 })
        : Promise.resolve([]),
    ]);

    const subMap = new Map<string, (typeof submissions)[number]>();
    for (const s of submissions) {
      subMap.set(s.assignment.toString(), s);
    }

    const attemptStatsMap = new Map<
      string,
      { count: number; bestScore: number; latestAttempt: (typeof quizAttempts)[number] }
    >();
    for (const att of quizAttempts) {
      const qId = att.quiz.toString();
      const prev = attemptStatsMap.get(qId);
      if (!prev) {
        attemptStatsMap.set(qId, {
          count: 1,
          bestScore: att.score,
          latestAttempt: att,
        });
      } else {
        attemptStatsMap.set(qId, {
          count: prev.count + 1,
          bestScore: att.score > prev.bestScore ? att.score : prev.bestScore,
          latestAttempt: prev.latestAttempt,
        });
      }
    }

    const now = Date.now();
    type ItemStatus = 'passed' | 'graded_failed' | 'submitted' | 'pending' | 'overdue';

    interface OverviewTaskItem {
      id: string;
      kind: 'assignment' | 'quiz';
      title: string;
      courseId: string;
      courseTitle: string;
      dueDate: string | null;
      isOpen: boolean;
      status: ItemStatus;
      score: number | null;
      maxScore: number;
    }

    const allTasks: OverviewTaskItem[] = [];

    for (const asm of assignments) {
      const sub = subMap.get(asm._id.toString());
      const dueMs = asm.dueDate ? new Date(asm.dueDate).getTime() : null;
      let status: ItemStatus = 'pending';
      let score: number | null = null;

      if (sub) {
        if (typeof sub.grade === 'number') {
          score = sub.grade;
          status = isAssignmentPassed(sub.grade, asm.maxScore, asm.passingScore)
            ? 'passed'
            : 'graded_failed';
        } else {
          status = 'submitted';
        }
      } else if (dueMs !== null && dueMs < now) {
        status = 'overdue';
      }

      const cId = asm.course.toString();
      allTasks.push({
        id: asm._id.toString(),
        kind: 'assignment',
        title: asm.title,
        courseId: cId,
        courseTitle: courseTitleMap.get(cId) || 'Khóa học',
        dueDate: asm.dueDate ? asm.dueDate.toISOString() : null,
        isOpen: asm.isOpen !== false,
        status,
        score,
        maxScore: asm.maxScore,
      });
    }

    for (const quiz of quizzes) {
      const stats = attemptStatsMap.get(quiz._id.toString());
      const dueMs = quiz.dueDate ? new Date(quiz.dueDate).getTime() : null;
      let status: ItemStatus = 'pending';
      let score: number | null = null;

      if (stats) {
        score = stats.bestScore;
        status = isAssignmentPassed(
          stats.bestScore,
          quiz.maxScore,
          quiz.passingScore
        )
          ? 'passed'
          : 'graded_failed';
      } else if (dueMs !== null && dueMs < now) {
        status = 'overdue';
      }

      const cId = quiz.course.toString();
      allTasks.push({
        id: quiz._id.toString(),
        kind: 'quiz',
        title: quiz.title,
        courseId: cId,
        courseTitle: courseTitleMap.get(cId) || 'Khóa học',
        dueDate: quiz.dueDate ? quiz.dueDate.toISOString() : null,
        isOpen: quiz.isOpen !== false,
        status,
        score,
        maxScore: quiz.maxScore,
      });
    }

    const calendarEvents = allTasks.filter((t) => Boolean(t.dueDate));

    const todoItems = allTasks
      .filter((t) => t.status !== 'passed' && t.status !== 'submitted' && t.isOpen)
      .sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });

    // Điểm mới chấm / vừa hoàn thành gần đây
    const asmMap = new Map(assignments.map((a) => [a._id.toString(), a]));
    const quizMap = new Map(quizzes.map((q) => [q._id.toString(), q]));

    const recentGrades = [
      ...submissions
        .filter((s) => typeof s.grade === 'number')
        .map((s) => {
          const asm = asmMap.get(s.assignment.toString());
          const cId = asm ? asm.course.toString() : '';
          return {
            id: s.assignment.toString(),
            kind: 'assignment' as const,
            title: asm?.title || 'Bài tập',
            courseId: cId,
            courseTitle: courseTitleMap.get(cId) || 'Khóa học',
            score: s.grade!,
            maxScore: asm?.maxScore || 10,
            passed: asm
              ? isAssignmentPassed(s.grade!, asm.maxScore, asm.passingScore)
              : false,
            gradedAt: (s.updatedAt || s.submittedAt).toISOString(),
          };
        }),
      ...quizAttempts.map((att) => {
        const quiz = quizMap.get(att.quiz.toString());
        const cId = quiz ? quiz.course.toString() : '';
        return {
          id: att.quiz.toString(),
          kind: 'quiz' as const,
          title: quiz?.title || 'Quiz',
          courseId: cId,
          courseTitle: courseTitleMap.get(cId) || 'Khóa học',
          score: att.score,
          maxScore: att.maxScore || quiz?.maxScore || 10,
          passed: quiz
            ? isAssignmentPassed(att.score, quiz.maxScore, quiz.passingScore)
            : false,
          gradedAt: att.submittedAt.toISOString(),
        };
      }),
    ]
      .sort((a, b) => new Date(b.gradedAt).getTime() - new Date(a.gradedAt).getTime())
      .slice(0, 8);

    res.status(200).json({
      success: true,
      data: {
        enrollments: enrichedEnrollments,
        pendingEnrollments,
        calendarEvents,
        todoItems,
        recentGrades,
      },
    });
  } catch (error) {
    next(error);
  }
};
