import { Request, Response, NextFunction } from 'express';
import Enrollment from '../models/Enrollment';
import Course from '../models/Course';
import ErrorResponse from '../utils/errorResponse';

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

    // Kiểm tra nếu sinh viên đã ghi danh vào khóa học này rồi thì trả về lỗi 400
    const existingEnrollment = await Enrollment.findOne({
      student: req.user._id,
      course: courseId
    });

    if (existingEnrollment) {
      return next(
        new ErrorResponse('Bạn đã ghi danh vào khóa học này rồi', 400)
      );
    }

    // Tạo bản ghi ghi danh mới
    const enrollment = await Enrollment.create({
      student: req.user._id,
      course: courseId,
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
      message: 'Ghi danh khóa học thành công',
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

    res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments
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

    const courseId = req.params.courseId || req.params.id;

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

    // Lấy danh sách ghi danh và populate thông tin sinh viên
    const enrollments = await Enrollment.find({ course: courseId })
      .populate('student', 'name email avatar role')
      .sort({ enrolledAt: -1 });

    res.status(200).json({
      success: true,
      count: enrollments.length,
      data: enrollments
    });
  } catch (error) {
    next(error);
  }
};
