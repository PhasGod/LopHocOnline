import { Request, Response, NextFunction } from 'express';
import Course from '../models/Course';
import Category from '../models/Category';
import Enrollment from '../models/Enrollment';
import Assignment from '../models/Assignment';
import Submission from '../models/Submission';
import Quiz from '../models/Quiz';
import QuizAttempt from '../models/QuizAttempt';
import ErrorResponse from '../utils/errorResponse';
import { IMaterial, MaterialType } from '../types';
import { computeCourseProgressForEnrollments } from '../utils/progressHelper';

/**
 * @desc    Lấy danh sách tất cả các khóa học
 * @route   GET /api/courses
 * @access  Public
 */
export const getAllCourses = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { title, keyword, search, category, teacher } = req.query;
    const filter: Record<string, unknown> = {};

    // Hỗ trợ tìm kiếm theo tiêu đề (title, keyword hoặc search)
    const searchTerm = (title || keyword || search) as string | undefined;
    if (searchTerm && typeof searchTerm === 'string' && searchTerm.trim() !== '') {
      filter.title = { $regex: searchTerm.trim(), $options: 'i' };
    }

    // Lọc theo danh mục (category)
    if (category && typeof category === 'string' && category.trim() !== '') {
      filter.category = category.trim();
    }

    // Lọc theo giảng viên (teacher)
    if (teacher && typeof teacher === 'string' && teacher.trim() !== '') {
      filter.teacher = teacher.trim();
    }

    // Lấy danh sách khóa học và populate category, teacher (name, email)
    const courses = await Course.find(filter)
      .populate('category', 'name description')
      .populate('teacher', 'name email');

    res.status(200).json({
      success: true,
      count: courses.length,
      data: courses
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy chi tiết một khóa học theo ID (kiểm tra ghi danh để mở khóa tài liệu)
 * @route   GET /api/courses/:id
 * @access  Public (ẩn nội dung bài học nếu học viên chưa ghi danh)
 */
export const getCourseById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    const course = await Course.findById(id)
      .populate('category', 'name description')
      .populate('teacher', 'name email');

    if (!course) {
      return next(new ErrorResponse(`Không tìm thấy khóa học với ID: ${id}`, 404));
    }

    const totalMaterialsCount = course.materials ? course.materials.length : 0;
    const teacherId =
      typeof course.teacher === 'object' && course.teacher && '_id' in course.teacher
        ? String((course.teacher as { _id: unknown })._id)
        : String(course.teacher);

    const isAdmin = req.user?.role === 'admin';
    const isTeacherOwner = Boolean(req.user && teacherId === req.user._id.toString());

    let isEnrolled = false;
    let approvalStatus: 'pending' | 'approved' | null = null;
    let canAccessContent = isAdmin || isTeacherOwner;
    let enrollmentPayload: Record<string, unknown> | null = null;

    if (req.user && req.user.role === 'student') {
      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: course._id
      });

      if (enrollment) {
        if (enrollment.approvalStatus === 'pending') {
          approvalStatus = 'pending';
          isEnrolled = false;
          canAccessContent = false;
          enrollmentPayload = {
            ...enrollment.toObject(),
            approvalStatus: 'pending'
          };
        } else {
          approvalStatus = 'approved';
          isEnrolled = true;
          canAccessContent = true;
          const [progress] = await computeCourseProgressForEnrollments(
            course._id.toString(),
            [enrollment]
          );
          enrollmentPayload = {
            ...enrollment.toObject(),
            approvalStatus: 'approved',
            progress
          };
        }
      }
    }

    const courseObj = course.toObject();
    if (!canAccessContent) {
      // Syllabus Preview: giữ tiêu đề và loại bài học để SV xem trước lộ trình, ẩn link/nội dung chi tiết
      courseObj.materials = (courseObj.materials || []).map((m) => ({
        _id: m._id,
        title: m.title,
        type: m.type,
      }));
    }

    res.status(200).json({
      success: true,
      data: courseObj,
      meta: {
        isEnrolled,
        approvalStatus,
        canAccessContent,
        totalMaterialsCount,
        enrollment: enrollmentPayload
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Tạo khóa học mới (dành cho teacher hoặc admin, tự động gán teacher = req.user._id)
 * @route   POST /api/courses
 * @access  Private (Teacher, Admin)
 */
export const createCourse = async (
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

    const { title, description, category, materials } = req.body;

    if (!title || !description || !category) {
      return next(
        new ErrorResponse(
          'Vui lòng nhập đầy đủ các thông tin: title, description, category',
          400
        )
      );
    }

    // Kiểm tra danh mục có tồn tại không
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return next(
        new ErrorResponse(`Không tìm thấy danh mục với ID: ${category}`, 404)
      );
    }

    // Tự động gán teacher = req.user._id
    const newCourse = await Course.create({
      title,
      description,
      category,
      teacher: req.user._id,
      materials: materials || []
    });

    const populatedCourse = await Course.findById(newCourse._id)
      .populate('category', 'name description')
      .populate('teacher', 'name email');

    res.status(201).json({
      success: true,
      message: 'Tạo khóa học thành công',
      data: populatedCourse || newCourse
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cập nhật khóa học (chỉ giảng viên sở hữu hoặc admin)
 * @route   PUT /api/courses/:id
 * @access  Private (Teacher owner, Admin)
 */
export const updateCourse = async (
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

    const { id } = req.params;
    const course = await Course.findById(id);

    if (!course) {
      return next(new ErrorResponse(`Không tìm thấy khóa học với ID: ${id}`, 404));
    }

    // Kiểm tra xem người thực hiện có phải là giảng viên sở hữu hoặc admin
    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền chỉnh sửa khóa học này', 403)
      );
    }

    // Nếu có cập nhật category, kiểm tra danh mục có tồn tại
    if (req.body.category) {
      const categoryExists = await Category.findById(req.body.category);
      if (!categoryExists) {
        return next(
          new ErrorResponse(
            `Không tìm thấy danh mục với ID: ${req.body.category}`,
            404
          )
        );
      }
    }

    const updateData = { ...req.body };
    // Giảng viên không được tự ý chuyển quyền sở hữu teacher cho người khác
    if (!isAdmin) {
      delete updateData.teacher;
    }

    const updatedCourse = await Course.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    })
      .populate('category', 'name description')
      .populate('teacher', 'name email');

    res.status(200).json({
      success: true,
      message: 'Cập nhật khóa học thành công',
      data: updatedCourse
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Xóa khóa học (chỉ giảng viên sở hữu hoặc admin)
 * @route   DELETE /api/courses/:id
 * @access  Private (Teacher owner, Admin)
 */
export const deleteCourse = async (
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

    const { id } = req.params;
    const course = await Course.findById(id);

    if (!course) {
      return next(new ErrorResponse(`Không tìm thấy khóa học với ID: ${id}`, 404));
    }

    // Kiểm tra xem người thực hiện có phải là giảng viên sở hữu hoặc admin
    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền xóa khóa học này', 403)
      );
    }

    // Xóa tất cả các bản ghi ghi danh, bài tập, bài nộp và quiz liên quan tới khóa học này
    const [assignments, quizzes] = await Promise.all([
      Assignment.find({ course: course._id }).select('_id'),
      Quiz.find({ course: course._id }).select('_id'),
    ]);
    const assignmentIds = assignments.map((a) => a._id);
    const quizIds = quizzes.map((q) => q._id);

    await Promise.all([
      Enrollment.deleteMany({ course: course._id }),
      assignmentIds.length > 0
        ? Submission.deleteMany({ assignment: { $in: assignmentIds } })
        : Promise.resolve(),
      Assignment.deleteMany({ course: course._id }),
      quizIds.length > 0
        ? QuizAttempt.deleteMany({ quiz: { $in: quizIds } })
        : Promise.resolve(),
      Quiz.deleteMany({ course: course._id }),
    ]);

    // Xóa khóa học
    await course.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Xóa khóa học thành công',
      data: {}
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Thêm tài liệu/bài học mới vào mảng materials của khóa học (giảng viên sở hữu hoặc admin)
 * @route   POST /api/courses/:id/materials
 * @access  Private (Teacher owner, Admin)
 */
export const addMaterial = async (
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

    const { id } = req.params;
    const course = await Course.findById(id);

    if (!course) {
      return next(new ErrorResponse(`Không tìm thấy khóa học với ID: ${id}`, 404));
    }

    // Kiểm tra xem người thực hiện có phải là giảng viên sở hữu hoặc admin
    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse(
          'Bạn không có quyền thêm tài liệu vào khóa học này',
          403
        )
      );
    }

    const { title, type, contentUrl, body } = req.body;

    if (!title || !type) {
      return next(
        new ErrorResponse(
          'Vui lòng nhập đầy đủ tiêu đề (title) và loại tài liệu (type)',
          400
        )
      );
    }

    const validTypes: MaterialType[] = ['pdf', 'video_link', 'reading'];
    if (!validTypes.includes(type)) {
      return next(
        new ErrorResponse(
          'Loại tài liệu phải là một trong: pdf, video_link, reading',
          400
        )
      );
    }

    const newMaterial: IMaterial = {
      title: title.trim(),
      type,
      contentUrl: contentUrl ? contentUrl.trim() : undefined,
      body: body ? body.trim() : undefined
    };

    course.materials.push(newMaterial);
    await course.save();

    res.status(201).json({
      success: true,
      message: 'Thêm tài liệu vào khóa học thành công',
      data: course
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy danh sách tất cả danh mục khóa học (công khai cho học viên và khách)
 * @route   GET /api/courses/categories
 * @access  Public
 */
export const getCourseCategories = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const categories = await Category.find().sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
    });
  } catch (error) {
    next(error);
  }
};
