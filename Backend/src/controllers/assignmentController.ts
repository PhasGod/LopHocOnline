import { Request, Response, NextFunction } from 'express';
import Assignment from '../models/Assignment';
import Course from '../models/Course';
import Submission from '../models/Submission';
import Enrollment from '../models/Enrollment';
import ErrorResponse from '../utils/errorResponse';
import {
  getEffectivePassingScore,
  getLateMaxScore,
  isAssignmentPassed,
} from '../utils/gradeScale';
import {
  computeCourseProgressForEnrollments,
  syncEnrollmentProgress,
} from '../utils/progressHelper';
import { IUserDocument, VisibilityStatus } from '../types';

/**
 * Kiểm tra quyền xem bài tập của khóa học (Admin, Giảng viên sở hữu, hoặc Học viên đã ghi danh)
 */
const ensureCourseContentAccess = async (
  courseId: string,
  user: IUserDocument | undefined
): Promise<{
  allowed: boolean;
  isTeacherOrAdmin: boolean;
  error?: ErrorResponse;
}> => {
  if (!user) {
    return {
      allowed: false,
      isTeacherOrAdmin: false,
      error: new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401),
    };
  }

  const course = await Course.findById(courseId).select('teacher');
  if (!course) {
    return {
      allowed: false,
      isTeacherOrAdmin: false,
      error: new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404),
    };
  }

  const isAdmin = user.role === 'admin';
  const isTeacherOwner = course.teacher.toString() === user._id.toString();
  if (isAdmin || isTeacherOwner) {
    return { allowed: true, isTeacherOrAdmin: true };
  }

  const enrollment = await Enrollment.findOne({
    course: courseId,
    student: user._id,
    approvalStatus: { $ne: 'pending' },
  }).select('_id');

  if (!enrollment) {
    return {
      allowed: false,
      isTeacherOrAdmin: false,
      error: new ErrorResponse(
        'Bạn cần ghi danh vào khóa học này để xem danh sách bài tập',
        403
      ),
    };
  }

  return { allowed: true, isTeacherOrAdmin: false };
};

/**
 * Đồng bộ tiến độ cho toàn bộ học viên đang ghi danh trong khóa học
 */
const resyncCourseEnrollments = async (courseId: string): Promise<void> => {
  const enrollments = await Enrollment.find({ course: courseId });
  if (enrollments.length > 0) {
    await computeCourseProgressForEnrollments(courseId, enrollments);
  }
};

/**
 * @desc    Tạo bài tập mới cho khóa học (chỉ dành cho giảng viên sở hữu khóa học)
 * @route   POST /api/assignments/course/:courseId
 * @access  Private (Teacher)
 */
export const createAssignment = async (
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

    const { courseId } = req.params;
    const {
      title,
      instructions,
      attachmentUrl,
      attachmentName,
      dueDate,
      maxScore,
      passingScore,
      isOpen,
      allowLateSubmission,
      visibility,
    } = req.body;

    if (!title || !dueDate) {
      return next(
        new ErrorResponse(
          'Vui lòng nhập đầy đủ thông tin: tiêu đề bài tập (title) và hạn nộp (dueDate)',
          400
        )
      );
    }

    const parsedDueDate = new Date(dueDate);
    if (isNaN(parsedDueDate.getTime())) {
      return next(
        new ErrorResponse('Hạn nộp bài tập (dueDate) không hợp lệ', 400)
      );
    }

    // Kiểm tra khóa học có tồn tại hay không
    const course = await Course.findById(courseId);
    if (!course) {
      return next(
        new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404)
      );
    }

    // Kiểm tra người tạo có đúng là giảng viên sở hữu khóa học hay không (hoặc là admin)
    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse(
          'Bạn không có quyền tạo bài tập cho khóa học này',
          403
        )
      );
    }

    let parsedMaxScore = 10;
    if (maxScore !== undefined) {
      parsedMaxScore = Number(maxScore);
      if (isNaN(parsedMaxScore) || parsedMaxScore <= 0) {
        return next(
          new ErrorResponse('Điểm tối đa (maxScore) phải là số dương', 400)
        );
      }
    }

    let parsedPassingScore = getEffectivePassingScore(parsedMaxScore);
    if (passingScore !== undefined && passingScore !== null && passingScore !== '') {
      parsedPassingScore = Number(passingScore);
      if (
        isNaN(parsedPassingScore) ||
        parsedPassingScore < 0 ||
        parsedPassingScore > parsedMaxScore
      ) {
        return next(
          new ErrorResponse(
            `Điểm đạt tối thiểu phải nằm trong khoảng 0 - ${parsedMaxScore}`,
            400
          )
        );
      }
    }

    const parsedVisibility: VisibilityStatus =
      visibility === 'public' ? 'public' : 'private';

    const newAssignment = await Assignment.create({
      course: courseId,
      title: typeof title === 'string' ? title.trim() : title,
      instructions: typeof instructions === 'string' ? instructions.trim() : instructions,
      attachmentUrl:
        typeof attachmentUrl === 'string' && attachmentUrl.trim()
          ? attachmentUrl.trim()
          : undefined,
      attachmentName:
        typeof attachmentName === 'string' && attachmentName.trim()
          ? attachmentName.trim()
          : undefined,
      dueDate: parsedDueDate,
      maxScore: parsedMaxScore,
      passingScore: parsedPassingScore,
      isOpen: typeof isOpen === 'boolean' ? isOpen : true,
      allowLateSubmission:
        typeof allowLateSubmission === 'boolean' ? allowLateSubmission : true,
      visibility: parsedVisibility,
    });

    if (parsedVisibility === 'public') {
      await resyncCourseEnrollments(String(courseId));
    }

    res.status(201).json({
      success: true,
      message: 'Tạo bài tập thành công',
      data: newAssignment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy danh sách tất cả bài tập của một khóa học theo courseId
 * @route   GET /api/assignments/course/:courseId
 * @access  Private (Protect)
 */
export const getAssignmentsByCourse = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const courseId = String(req.params.courseId);

    const access = await ensureCourseContentAccess(courseId, req.user);
    if (!access.allowed && access.error) {
      return next(access.error);
    }

    const filter: Record<string, unknown> = { course: courseId };
    if (!access.isTeacherOrAdmin) {
      filter.visibility = { $ne: 'private' };
    }

    const assignments = await Assignment.find(filter).sort({
      createdAt: -1
    });

    if (access.isTeacherOrAdmin && assignments.length > 0) {
      const assignmentIds = assignments.map((a) => a._id);
      const stats = await Submission.aggregate<{
        _id: unknown;
        submissionCount: number;
        gradedCount: number;
      }>([
        { $match: { assignment: { $in: assignmentIds } } },
        {
          $group: {
            _id: '$assignment',
            submissionCount: { $sum: 1 },
            gradedCount: {
              $sum: {
                $cond: [{ $ne: [{ $ifNull: ['$grade', null] }, null] }, 1, 0],
              },
            },
          },
        },
      ]);

      const statsMap = new Map<
        string,
        { submissionCount: number; gradedCount: number; ungradedCount: number }
      >();
      for (const item of stats) {
        statsMap.set(String(item._id), {
          submissionCount: item.submissionCount,
          gradedCount: item.gradedCount,
          ungradedCount: item.submissionCount - item.gradedCount,
        });
      }

      const enriched = assignments.map((asm) => {
        const st = statsMap.get(asm._id.toString()) || {
          submissionCount: 0,
          gradedCount: 0,
          ungradedCount: 0,
        };
        return {
          ...asm.toObject(),
          ...st,
        };
      });

      res.status(200).json({
        success: true,
        count: enriched.length,
        data: enriched,
      });
      return;
    }

    res.status(200).json({
      success: true,
      count: assignments.length,
      data: assignments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Sinh viên nộp bài tập theo assignmentId (hỗ trợ tạo mới hoặc cập nhật bài nộp)
 * @route   POST /api/assignments/:assignmentId/submit
 * @access  Private (Student)
 */
export const submitAssignment = async (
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

    const { assignmentId } = req.params;
    const { textContent, fileUrl } = req.body;

    if (!textContent && !fileUrl) {
      return next(
        new ErrorResponse(
          'Vui lòng cung cấp nội dung bài nộp (textContent) hoặc đường dẫn tệp (fileUrl)',
          400
        )
      );
    }

    // Kiểm tra bài tập tồn tại
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return next(
        new ErrorResponse(`Không tìm thấy bài tập với ID: ${assignmentId}`, 404)
      );
    }

    if (assignment.visibility === 'private') {
      return next(
        new ErrorResponse('Bài tập này hiện đang ở chế độ riêng tư, chưa mở cho học viên', 403)
      );
    }

    if (assignment.isOpen === false) {
      return next(
        new ErrorResponse('Bài tập này đã được giảng viên đóng, không nhận bài nộp', 400)
      );
    }

    // Kiểm tra sinh viên đã ghi danh và được Admin duyệt vào khóa học này chưa
    const isEnrolled = await Enrollment.findOne({
      course: assignment.course,
      student: req.user._id,
      approvalStatus: { $ne: 'pending' },
    });

    if (!isEnrolled) {
      return next(
        new ErrorResponse(
          'Bạn chưa ghi danh vào khóa học này nên không thể nộp bài tập',
          403
        )
      );
    }

    // Kiểm tra hạn nộp & chính sách nộp trễ
    const nowCheck = new Date();
    if (
      nowCheck > new Date(assignment.dueDate) &&
      assignment.allowLateSubmission === false
    ) {
      return next(
        new ErrorResponse(
          'Bài tập đã quá hạn nộp và giảng viên không cho phép nộp trễ',
          400
        )
      );
    }

    // Kiểm tra bài nộp trước đó của sinh viên này cho bài tập hiện tại
    let submission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user._id
    });

    const trimmedTextContent =
      typeof textContent === 'string' ? textContent.trim() : textContent;
    const trimmedFileUrl =
      typeof fileUrl === 'string' ? fileUrl.trim() : fileUrl;

    const now = new Date();
    const isLate = now > new Date(assignment.dueDate);

    if (submission) {
      // Nếu bài đã được chấm Đạt (>= passingScore) thì khóa không cho nộp lại
      if (
        isAssignmentPassed(
          submission.grade,
          assignment.maxScore,
          assignment.passingScore
        )
      ) {
        return next(
          new ErrorResponse(
            'Bạn đã đạt bài tập này nên không thể nộp lại',
            400
          )
        );
      }

      // Cho phép nộp lại khi chưa chấm hoặc chưa đạt: reset điểm/nhận xét cũ để chờ chấm lại
      if (textContent !== undefined) {
        submission.textContent = trimmedTextContent;
      }
      if (fileUrl !== undefined) {
        submission.fileUrl = trimmedFileUrl;
      }
      submission.submittedAt = now;
      submission.isLate = isLate;
      submission.grade = undefined;
      submission.feedback = undefined;
      await submission.save();

      await syncEnrollmentProgress(
        req.user._id.toString(),
        assignment.course.toString()
      );

      res.status(200).json({
        success: true,
        message: isLate
          ? 'Cập nhật bài nộp thành công (Ghi nhận nộp trễ)'
          : 'Cập nhật bài nộp thành công',
        data: submission
      });
    } else {
      // Tạo mới bài nộp nếu chưa có
      submission = await Submission.create({
        assignment: assignmentId,
        student: req.user._id,
        textContent: trimmedTextContent,
        fileUrl: trimmedFileUrl,
        submittedAt: now,
        isLate
      });

      res.status(201).json({
        success: true,
        message: isLate
          ? 'Nộp bài tập thành công (Ghi nhận nộp trễ)'
          : 'Nộp bài tập thành công',
        data: submission
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Giảng viên sở hữu khóa học hoặc admin xem danh sách bài nộp của một bài tập
 * @route   GET /api/assignments/:assignmentId/submissions
 * @access  Private (Teacher owner, Admin)
 */
export const getSubmissionsByAssignment = async (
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

    const { assignmentId } = req.params;

    // Tìm bài tập
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return next(
        new ErrorResponse(`Không tìm thấy bài tập với ID: ${assignmentId}`, 404)
      );
    }

    // Tìm khóa học tương ứng để kiểm tra quyền
    const course = await Course.findById(assignment.course);
    if (!course) {
      return next(
        new ErrorResponse('Không tìm thấy khóa học chứa bài tập này', 404)
      );
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse(
          'Bạn không có quyền xem danh sách bài nộp của bài tập này',
          403
        )
      );
    }

    // Lấy danh sách bài nộp và populate thông tin sinh viên name, email, avatar
    const submissions = await Submission.find({ assignment: assignmentId })
      .populate('student', 'name email avatar')
      .sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Giảng viên sở hữu khóa học hoặc admin chấm điểm và nhận xét cho bài nộp
 * @route   PUT /api/assignments/submissions/:submissionId/grade
 * @access  Private (Teacher owner, Admin)
 */
export const gradeSubmission = async (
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

    const { submissionId } = req.params;
    const { grade, feedback } = req.body;

    if (grade === undefined || grade === null) {
      return next(new ErrorResponse('Vui lòng cung cấp điểm số (grade)', 400));
    }

    const parsedGrade = Number(grade);
    if (isNaN(parsedGrade) || parsedGrade < 0) {
      return next(
        new ErrorResponse('Điểm số phải là một số không âm', 400)
      );
    }

    const submission = await Submission.findById(submissionId);
    if (!submission) {
      return next(
        new ErrorResponse(`Không tìm thấy bài nộp với ID: ${submissionId}`, 404)
      );
    }

    const assignment = await Assignment.findById(submission.assignment);
    if (!assignment) {
      return next(
        new ErrorResponse('Không tìm thấy bài tập liên quan đến bài nộp này', 404)
      );
    }

    const course = await Course.findById(assignment.course);
    if (!course) {
      return next(
        new ErrorResponse('Không tìm thấy khóa học liên quan đến bài nộp này', 404)
      );
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse(
          'Bạn không có quyền chấm điểm cho bài nộp này',
          403
        )
      );
    }

    const isLate =
      Boolean(submission.isLate) ||
      new Date(submission.submittedAt) > new Date(assignment.dueDate);
    const allowedMaxScore = isLate
      ? getLateMaxScore(assignment.maxScore)
      : assignment.maxScore;

    if (allowedMaxScore !== undefined && parsedGrade > allowedMaxScore) {
      return next(
        new ErrorResponse(
          isLate
            ? `Bài nộp trễ bị giới hạn tối đa 90% điểm (${allowedMaxScore}/${assignment.maxScore})`
            : `Điểm số không được vượt quá điểm tối đa (${assignment.maxScore})`,
          400
        )
      );
    }

    submission.isLate = isLate;
    submission.grade = parsedGrade;
    if (feedback !== undefined) {
      submission.feedback = typeof feedback === 'string' ? feedback.trim() : feedback;
    }
    await submission.save();

    await syncEnrollmentProgress(
      submission.student.toString(),
      course._id.toString()
    );

    const populatedSubmission = await Submission.findById(submission._id)
      .populate('student', 'name email avatar')
      .populate('assignment', 'title maxScore passingScore dueDate');

    res.status(200).json({
      success: true,
      message: 'Chấm điểm bài nộp thành công',
      data: populatedSubmission || submission
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy chi tiết bài tập theo ID
 * @route   GET /api/assignments/:id
 * @access  Private (Protect)
 */
export const getAssignmentById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    const assignment = await Assignment.findById(id).populate('course', 'title teacher');
    if (!assignment) {
      return next(
        new ErrorResponse(`Không tìm thấy bài tập với ID: ${id}`, 404)
      );
    }

    const courseId =
      typeof assignment.course === 'object' && assignment.course && '_id' in assignment.course
        ? String((assignment.course as { _id: unknown })._id)
        : String(assignment.course);

    const access = await ensureCourseContentAccess(courseId, req.user);
    if (!access.allowed && access.error) {
      return next(access.error);
    }

    if (!access.isTeacherOrAdmin && assignment.visibility === 'private') {
      return next(
        new ErrorResponse('Bài tập này hiện đang ở chế độ riêng tư', 403)
      );
    }

    if (access.isTeacherOrAdmin) {
      const submissionCount = await Submission.countDocuments({ assignment: id });
      res.status(200).json({
        success: true,
        data: {
          ...assignment.toObject(),
          submissionCount,
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: assignment
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cập nhật thông tin bài tập (Giảng viên sở hữu hoặc Admin)
 * @route   PUT /api/assignments/:id
 * @access  Private (Teacher owner, Admin)
 */
export const updateAssignment = async (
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

    const id = String(req.params.id);
    const assignment = await Assignment.findById(id);
    if (!assignment) {
      return next(
        new ErrorResponse(`Không tìm thấy bài tập với ID: ${id}`, 404)
      );
    }

    const course = await Course.findById(assignment.course);
    if (!course) {
      return next(new ErrorResponse('Không tìm thấy khóa học chứa bài tập này', 404));
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền chỉnh sửa bài tập này', 403)
      );
    }

    const submissionCount = await Submission.countDocuments({ assignment: id });
    const {
      title,
      instructions,
      attachmentUrl,
      attachmentName,
      dueDate,
      maxScore,
      passingScore,
      isOpen,
      allowLateSubmission,
      visibility,
    } = req.body;

    if (
      submissionCount > 0 &&
      maxScore !== undefined &&
      Number(maxScore) !== assignment.maxScore
    ) {
      return next(
        new ErrorResponse(
          'Không thể thay đổi thang điểm tối đa (maxScore) sau khi đã có sinh viên nộp bài',
          400
        )
      );
    }

    let nextMaxScore = assignment.maxScore;
    if (maxScore !== undefined) {
      const parsedMax = Number(maxScore);
      if (isNaN(parsedMax) || parsedMax <= 0) {
        return next(new ErrorResponse('Điểm tối đa phải là số dương', 400));
      }
      nextMaxScore = parsedMax;
    }

    let nextPassingScore = assignment.passingScore;
    let passingScoreChanged = false;
    if (passingScore !== undefined) {
      if (passingScore === null || passingScore === '') {
        nextPassingScore = getEffectivePassingScore(nextMaxScore);
      } else {
        const parsedPass = Number(passingScore);
        if (isNaN(parsedPass) || parsedPass < 0 || parsedPass > nextMaxScore) {
          return next(
            new ErrorResponse(
              `Điểm đạt tối thiểu phải nằm trong khoảng 0 - ${nextMaxScore}`,
              400
            )
          );
        }
        nextPassingScore = parsedPass;
      }
      passingScoreChanged = nextPassingScore !== assignment.passingScore;
    } else if (nextMaxScore !== assignment.maxScore) {
      nextPassingScore = getEffectivePassingScore(nextMaxScore);
      passingScoreChanged = true;
    }

    let dueDateChanged = false;
    if (dueDate !== undefined) {
      const parsedDueDate = new Date(dueDate);
      if (isNaN(parsedDueDate.getTime())) {
        return next(new ErrorResponse('Hạn nộp bài tập (dueDate) không hợp lệ', 400));
      }
      dueDateChanged = parsedDueDate.getTime() !== new Date(assignment.dueDate).getTime();
      assignment.dueDate = parsedDueDate;
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return next(new ErrorResponse('Tiêu đề bài tập không được để trống', 400));
      }
      assignment.title = title.trim();
    }

    if (instructions !== undefined) {
      assignment.instructions =
        typeof instructions === 'string' ? instructions.trim() : instructions;
    }

    if (attachmentUrl !== undefined) {
      assignment.attachmentUrl =
        typeof attachmentUrl === 'string' && attachmentUrl.trim()
          ? attachmentUrl.trim()
          : undefined;
    }

    if (attachmentName !== undefined) {
      assignment.attachmentName =
        typeof attachmentName === 'string' && attachmentName.trim()
          ? attachmentName.trim()
          : undefined;
    }

    if (typeof isOpen === 'boolean') {
      assignment.isOpen = isOpen;
    }

    if (typeof allowLateSubmission === 'boolean') {
      assignment.allowLateSubmission = allowLateSubmission;
    }

    let visibilityChanged = false;
    if (visibility !== undefined) {
      if (visibility !== 'public' && visibility !== 'private') {
        return next(
          new ErrorResponse('Trạng thái hiển thị phải là public hoặc private', 400)
        );
      }
      visibilityChanged = visibility !== assignment.visibility;
      assignment.visibility = visibility;
    }

    assignment.maxScore = nextMaxScore;
    assignment.passingScore = nextPassingScore;
    await assignment.save();

    // Nếu sửa hạn nộp khi đã có bài nộp -> tính lại isLate cho toàn bộ bài đã nộp
    if (dueDateChanged && submissionCount > 0) {
      const subs = await Submission.find({ assignment: id });
      const newDueTime = new Date(assignment.dueDate).getTime();
      const bulkOps = subs.map((s) => ({
        updateOne: {
          filter: { _id: s._id },
          update: { $set: { isLate: new Date(s.submittedAt).getTime() > newDueTime } },
        },
      }));
      if (bulkOps.length > 0) {
        await Submission.bulkWrite(bulkOps);
      }
    }

    if (visibilityChanged || passingScoreChanged) {
      await resyncCourseEnrollments(course._id.toString());
    }

    res.status(200).json({
      success: true,
      message: 'Cập nhật bài tập thành công',
      data: {
        ...assignment.toObject(),
        submissionCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Xóa bài tập và toàn bộ bài nộp liên quan (Giảng viên sở hữu hoặc Admin)
 * @route   DELETE /api/assignments/:id
 * @access  Private (Teacher owner, Admin)
 */
export const deleteAssignment = async (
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

    const id = String(req.params.id);
    const assignment = await Assignment.findById(id);
    if (!assignment) {
      return next(
        new ErrorResponse(`Không tìm thấy bài tập với ID: ${id}`, 404)
      );
    }

    const course = await Course.findById(assignment.course);
    if (!course) {
      return next(new ErrorResponse('Không tìm thấy khóa học chứa bài tập này', 404));
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền xóa bài tập này', 403)
      );
    }

    const deletedSubmissions = await Submission.deleteMany({ assignment: id });
    await assignment.deleteOne();
    await resyncCourseEnrollments(course._id.toString());

    res.status(200).json({
      success: true,
      message: 'Xóa bài tập thành công',
      data: {
        deletedSubmissionsCount: deletedSubmissions.deletedCount || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy thông tin bài nộp của chính sinh viên cho một bài tập
 * @route   GET /api/assignments/:assignmentId/my-submission
 * @access  Private (Student)
 */
export const getMySubmission = async (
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

    const { assignmentId } = req.params;

    const submission = await Submission.findOne({
      assignment: assignmentId,
      student: req.user._id
    }).populate('assignment', 'title maxScore passingScore dueDate');

    res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    next(error);
  }
};
