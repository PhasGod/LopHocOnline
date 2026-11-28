import { Request, Response, NextFunction } from 'express';
import Assignment from '../models/Assignment';
import Course from '../models/Course';
import Submission from '../models/Submission';
import Enrollment from '../models/Enrollment';
import ErrorResponse from '../utils/errorResponse';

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
    const { title, instructions, dueDate, maxScore } = req.body;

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

    let parsedMaxScore = 100;
    if (maxScore !== undefined) {
      parsedMaxScore = Number(maxScore);
      if (isNaN(parsedMaxScore) || parsedMaxScore < 0) {
        return next(
          new ErrorResponse('Điểm tối đa (maxScore) phải là số không âm', 400)
        );
      }
    }

    const newAssignment = await Assignment.create({
      course: courseId,
      title: typeof title === 'string' ? title.trim() : title,
      instructions: typeof instructions === 'string' ? instructions.trim() : instructions,
      dueDate: parsedDueDate,
      maxScore: parsedMaxScore
    });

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
    const { courseId } = req.params;

    // Kiểm tra khóa học tồn tại
    const course = await Course.findById(courseId);
    if (!course) {
      return next(
        new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404)
      );
    }

    const assignments = await Assignment.find({ course: courseId }).sort({
      createdAt: -1
    });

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

    // Kiểm tra sinh viên đã ghi danh vào khóa học này chưa
    const isEnrolled = await Enrollment.findOne({
      course: assignment.course,
      student: req.user._id
    });

    if (!isEnrolled) {
      return next(
        new ErrorResponse(
          'Bạn chưa ghi danh vào khóa học này nên không thể nộp bài tập',
          403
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

    if (submission) {
      // Cho phép cập nhật lại bài nộp đã có (upsert/update)
      if (textContent !== undefined) {
        submission.textContent = trimmedTextContent;
      }
      if (fileUrl !== undefined) {
        submission.fileUrl = trimmedFileUrl;
      }
      submission.submittedAt = new Date();
      await submission.save();

      res.status(200).json({
        success: true,
        message: 'Cập nhật bài nộp thành công',
        data: submission
      });
    } else {
      // Tạo mới bài nộp nếu chưa có
      submission = await Submission.create({
        assignment: assignmentId,
        student: req.user._id,
        textContent: trimmedTextContent,
        fileUrl: trimmedFileUrl,
        submittedAt: new Date()
      });

      res.status(201).json({
        success: true,
        message: 'Nộp bài tập thành công',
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

    if (assignment.maxScore !== undefined && parsedGrade > assignment.maxScore) {
      return next(
        new ErrorResponse(
          `Điểm số không được vượt quá điểm tối đa (${assignment.maxScore})`,
          400
        )
      );
    }

    submission.grade = parsedGrade;
    if (feedback !== undefined) {
      submission.feedback = typeof feedback === 'string' ? feedback.trim() : feedback;
    }
    await submission.save();

    const populatedSubmission = await Submission.findById(submission._id)
      .populate('student', 'name email avatar')
      .populate('assignment', 'title maxScore');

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

    res.status(200).json({
      success: true,
      data: assignment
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
    }).populate('assignment', 'title maxScore dueDate');

    res.status(200).json({
      success: true,
      data: submission
    });
  } catch (error) {
    next(error);
  }
};
