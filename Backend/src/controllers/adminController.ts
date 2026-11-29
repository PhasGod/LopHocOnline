import { Request, Response, NextFunction } from 'express';
import User from '../models/User';
import Category from '../models/Category';
import Course from '../models/Course';
import Enrollment from '../models/Enrollment';
import Assignment from '../models/Assignment';
import Submission from '../models/Submission';
import Quiz from '../models/Quiz';
import QuizAttempt from '../models/QuizAttempt';
import ErrorResponse from '../utils/errorResponse';
import { IUser } from '../types';

/**
 * @desc    Admin lấy thống kê tổng quan hệ thống
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
export const getAdminStats = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [
      totalUsers,
      studentsCount,
      teachersCount,
      adminsCount,
      blockedUsersCount,
      totalCourses,
      totalCategories,
      approvedEnrollments,
      pendingEnrollments,
      totalAssignments,
      totalQuizzes,
      recentUsers,
      recentCourses,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'teacher' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ isBlocked: true }),
      Course.countDocuments(),
      Category.countDocuments(),
      Enrollment.countDocuments({ approvalStatus: { $ne: 'pending' } }),
      Enrollment.countDocuments({ approvalStatus: 'pending' }),
      Assignment.countDocuments(),
      Quiz.countDocuments(),
      User.find().select('-password').sort({ createdAt: -1 }).limit(5),
      Course.find()
        .populate('teacher', 'name email')
        .populate('category', 'name')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          students: studentsCount,
          teachers: teachersCount,
          admins: adminsCount,
          blocked: blockedUsersCount,
        },
        courses: totalCourses,
        categories: totalCategories,
        enrollments: {
          approved: approvedEnrollments,
          pending: pendingEnrollments,
        },
        assessments: {
          assignments: totalAssignments,
          quizzes: totalQuizzes,
        },
        recentUsers,
        recentCourses,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin lấy danh sách tất cả người dùng trong hệ thống (hỗ trợ lọc role, status, tìm kiếm name/email)
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
export const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { role, status, search, keyword, name, email } = req.query;
    const filter: Record<string, unknown> = {};

    // Lọc theo vai trò (role)
    if (typeof role === 'string' && role.trim() !== '') {
      const trimmedRole = role.trim();
      if (['student', 'teacher', 'admin'].includes(trimmedRole)) {
        filter.role = trimmedRole as IUser['role'];
      }
    }

    // Lọc theo trạng thái (active / blocked)
    if (status === 'active') {
      filter.isBlocked = { $ne: true };
    } else if (status === 'blocked') {
      filter.isBlocked = true;
    }

    // Tìm kiếm theo từ khóa chung (name hoặc email)
    const searchTerm = (
      typeof search === 'string' && search.trim() !== ''
        ? search
        : typeof keyword === 'string' && keyword.trim() !== ''
        ? keyword
        : ''
    ).trim();

    if (searchTerm) {
      filter.$or = [
        { name: { $regex: searchTerm, $options: 'i' } },
        { email: { $regex: searchTerm, $options: 'i' } }
      ];
    } else {
      if (typeof name === 'string' && name.trim() !== '') {
        filter.name = { $regex: name.trim(), $options: 'i' };
      }
      if (typeof email === 'string' && email.trim() !== '') {
        filter.email = { $regex: email.trim(), $options: 'i' };
      }
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin tạo tài khoản người dùng mới (student, teacher hoặc admin)
 * @route   POST /api/admin/users
 * @access  Private (Admin)
 */
export const createUserByAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return next(
        new ErrorResponse('Vui lòng nhập đầy đủ họ tên, email và mật khẩu', 400)
      );
    }

    if (typeof password !== 'string' || password.length < 6) {
      return next(new ErrorResponse('Mật khẩu phải có ít nhất 6 ký tự', 400));
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new ErrorResponse('Địa chỉ email này đã được sử dụng', 400));
    }

    const validRole: IUser['role'] =
      role === 'admin' || role === 'teacher' || role === 'student'
        ? role
        : 'student';

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: validRole,
      isBlocked: false,
    });

    const created = await User.findById(user._id).select('-password');

    res.status(201).json({
      success: true,
      message: 'Tạo tài khoản thành công',
      data: created,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin cập nhật thông tin, vai trò hoặc đặt lại mật khẩu cho người dùng
 * @route   PUT /api/admin/users/:id
 * @access  Private (Admin)
 */
export const updateUserByAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new ErrorResponse('Vui lòng đăng nhập để thực hiện', 401));
    }

    const id = String(req.params.id);
    const { name, role, password, isBlocked } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return next(
        new ErrorResponse(`Không tìm thấy người dùng với ID: ${id}`, 404)
      );
    }

    const isSelf = req.user._id.toString() === id;

    if (role !== undefined) {
      if (!['student', 'teacher', 'admin'].includes(role)) {
        return next(new ErrorResponse('Vai trò không hợp lệ', 400));
      }
      if (isSelf && role !== 'admin') {
        return next(
          new ErrorResponse('Bạn không thể tự hạ quyền quản trị của chính mình', 400)
        );
      }
      user.role = role;
    }

    if (typeof isBlocked === 'boolean') {
      if (isSelf && isBlocked) {
        return next(
          new ErrorResponse('Quản trị viên không thể tự khóa chính mình', 400)
        );
      }
      user.isBlocked = isBlocked;
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return next(new ErrorResponse('Họ tên không được để trống', 400));
      }
      user.name = name.trim();
    }

    if (password !== undefined && password !== '') {
      if (typeof password !== 'string' || password.length < 6) {
        return next(new ErrorResponse('Mật khẩu mới phải có ít nhất 6 ký tự', 400));
      }
      user.password = password;
    }

    await user.save();

    const updated = await User.findById(id).select('-password');

    res.status(200).json({
      success: true,
      message: 'Cập nhật tài khoản thành công',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin xóa người dùng (chặn xóa nếu là giảng viên đang có khóa học)
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin)
 */
export const deleteUserByAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new ErrorResponse('Vui lòng đăng nhập để thực hiện', 401));
    }

    const id = String(req.params.id);
    if (req.user._id.toString() === id) {
      return next(
        new ErrorResponse('Bạn không thể tự xóa tài khoản của chính mình', 400)
      );
    }

    const user = await User.findById(id);
    if (!user) {
      return next(
        new ErrorResponse(`Không tìm thấy người dùng với ID: ${id}`, 404)
      );
    }

    const ownedCoursesCount = await Course.countDocuments({ teacher: id });
    if (ownedCoursesCount > 0) {
      return next(
        new ErrorResponse(
          `Không thể xóa tài khoản vì người dùng đang phụ trách ${ownedCoursesCount} khóa học. Hãy chuyển giao khóa học cho giảng viên khác hoặc dùng tính năng Khóa tài khoản.`,
          400
        )
      );
    }

    await Promise.all([
      Enrollment.deleteMany({ student: id }),
      Submission.deleteMany({ student: id }),
      QuizAttempt.deleteMany({ student: id }),
    ]);

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Xóa tài khoản người dùng thành công',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Khóa hoặc mở khóa tài khoản người dùng (không cho phép Admin tự khóa chính mình)
 * @route   PATCH /api/admin/users/:id/block
 * @access  Private (Admin)
 */
export const toggleBlockUser = async (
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

    // Không cho phép Admin tự khóa chính tài khoản của mình
    if (req.user._id.toString() === id) {
      return next(
        new ErrorResponse('Quản trị viên không thể tự khóa chính mình', 400)
      );
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return next(
        new ErrorResponse(`Không tìm thấy người dùng với ID: ${id}`, 404)
      );
    }

    // Đảo ngược trạng thái khóa (isBlocked = !isBlocked)
    user.isBlocked = !user.isBlocked;
    await user.save();

    res.status(200).json({
      success: true,
      message: user.isBlocked
        ? 'Đã khóa tài khoản người dùng thành công'
        : 'Đã mở khóa tài khoản người dùng thành công',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isBlocked: user.isBlocked
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Tạo danh mục khóa học mới
 * @route   POST /api/admin/categories
 * @access  Private (Admin)
 */
export const createCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return next(new ErrorResponse('Vui lòng nhập tên danh mục (name)', 400));
    }

    const trimmedName = name.trim();

    // Kiểm tra tên danh mục trùng lặp
    const existingCategory = await Category.findOne({ name: trimmedName });
    if (existingCategory) {
      return next(
        new ErrorResponse(`Danh mục '${trimmedName}' đã tồn tại trong hệ thống`, 400)
      );
    }

    const category = await Category.create({
      name: trimmedName,
      description:
        typeof description === 'string' ? description.trim() : undefined
    });

    res.status(201).json({
      success: true,
      message: 'Tạo danh mục thành công',
      data: category
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Xem danh sách tất cả các danh mục khóa học (kèm số lượng khóa học)
 * @route   GET /api/admin/categories
 * @access  Private (Admin)
 */
export const getCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ createdAt: -1 }),
      Course.aggregate<{ _id: unknown; count: number }>([
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const c of counts) {
      countMap.set(String(c._id), c.count);
    }

    const data = categories.map((cat) => ({
      ...cat.toObject(),
      courseCount: countMap.get(cat._id.toString()) || 0,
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
 * @desc    Cập nhật danh mục khóa học
 * @route   PUT /api/admin/categories/:id
 * @access  Private (Admin)
 */
export const updateCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return next(
        new ErrorResponse(`Không tìm thấy danh mục với ID: ${id}`, 404)
      );
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim() === '') {
        return next(new ErrorResponse('Tên danh mục không được để trống', 400));
      }
      const trimmedName = name.trim();
      if (trimmedName !== category.name) {
        const existingCategory = await Category.findOne({ name: trimmedName });
        if (existingCategory) {
          return next(
            new ErrorResponse(
              `Danh mục '${trimmedName}' đã tồn tại trong hệ thống`,
              400
            )
          );
        }
        category.name = trimmedName;
      }
    }

    if (description !== undefined) {
      category.description =
        typeof description === 'string' ? description.trim() : description;
    }

    await category.save();

    res.status(200).json({
      success: true,
      message: 'Cập nhật danh mục thành công',
      data: category
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Xóa danh mục khóa học (kiểm tra không cho xóa nếu đang có khóa học thuộc danh mục)
 * @route   DELETE /api/admin/categories/:id
 * @access  Private (Admin)
 */
export const deleteCategory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return next(
        new ErrorResponse(`Không tìm thấy danh mục với ID: ${id}`, 404)
      );
    }

    // Kiểm tra xem danh mục có đang được sử dụng bởi khóa học nào không
    const courseCount = await Course.countDocuments({ category: id });
    if (courseCount > 0) {
      return next(
        new ErrorResponse(
          `Không thể xóa danh mục này vì đang có ${courseCount} khóa học thuộc danh mục`,
          400
        )
      );
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Xóa danh mục thành công',
      data: {}
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin lấy danh sách toàn bộ khóa học kèm thống kê học viên & bài tập
 * @route   GET /api/admin/courses
 * @access  Private (Admin)
 */
export const getAdminCourses = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { search, category } = req.query;
    const filter: Record<string, unknown> = {};

    if (typeof search === 'string' && search.trim()) {
      filter.title = { $regex: search.trim(), $options: 'i' };
    }
    if (typeof category === 'string' && category.trim() && category !== 'all') {
      filter.category = category.trim();
    }

    const courses = await Course.find(filter)
      .populate('category', 'name')
      .populate('teacher', 'name email role')
      .sort({ createdAt: -1 });

    const courseIds = courses.map((c) => c._id);

    const [enrollStats, assignmentCounts, quizCounts] = await Promise.all([
      courseIds.length > 0
        ? Enrollment.aggregate<{
            _id: unknown;
            approvedCount: number;
            pendingCount: number;
          }>([
            { $match: { course: { $in: courseIds } } },
            {
              $group: {
                _id: '$course',
                approvedCount: {
                  $sum: { $cond: [{ $ne: ['$approvalStatus', 'pending'] }, 1, 0] },
                },
                pendingCount: {
                  $sum: { $cond: [{ $eq: ['$approvalStatus', 'pending'] }, 1, 0] },
                },
              },
            },
          ])
        : Promise.resolve([]),
      courseIds.length > 0
        ? Assignment.aggregate<{ _id: unknown; count: number }>([
            { $match: { course: { $in: courseIds } } },
            { $group: { _id: '$course', count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
      courseIds.length > 0
        ? Quiz.aggregate<{ _id: unknown; count: number }>([
            { $match: { course: { $in: courseIds } } },
            { $group: { _id: '$course', count: { $sum: 1 } } },
          ])
        : Promise.resolve([]),
    ]);

    const enrollMap = new Map(
      enrollStats.map((e) => [
        String(e._id),
        { approvedStudentsCount: e.approvedCount, pendingStudentsCount: e.pendingCount },
      ])
    );
    const asmMap = new Map(assignmentCounts.map((a) => [String(a._id), a.count]));
    const quizMap = new Map(quizCounts.map((q) => [String(q._id), q.count]));

    const data = courses.map((c) => {
      const cId = c._id.toString();
      const eStats = enrollMap.get(cId) || {
        approvedStudentsCount: 0,
        pendingStudentsCount: 0,
      };
      return {
        ...c.toObject(),
        ...eStats,
        materialsCount: c.materials?.length || 0,
        assignmentsCount: asmMap.get(cId) || 0,
        quizzesCount: quizMap.get(cId) || 0,
      };
    });

    res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin cập nhật thông tin khóa học hoặc chuyển giảng viên phụ trách
 * @route   PUT /api/admin/courses/:id
 * @access  Private (Admin)
 */
export const updateCourseByAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { title, description, category, teacher } = req.body;

    const course = await Course.findById(id);
    if (!course) {
      return next(new ErrorResponse(`Không tìm thấy khóa học với ID: ${id}`, 404));
    }

    if (category) {
      const catExists = await Category.findById(category);
      if (!catExists) {
        return next(new ErrorResponse('Không tìm thấy danh mục đã chọn', 404));
      }
      course.category = catExists._id;
    }

    if (teacher) {
      const teacherUser = await User.findById(teacher);
      if (!teacherUser || (teacherUser.role !== 'teacher' && teacherUser.role !== 'admin')) {
        return next(
          new ErrorResponse('Người dùng được chọn không phải là Giảng viên hợp lệ', 400)
        );
      }
      course.teacher = teacherUser._id;
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return next(new ErrorResponse('Tên khóa học không được để trống', 400));
      }
      course.title = title.trim();
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return next(new ErrorResponse('Mô tả khóa học không được để trống', 400));
      }
      course.description = description.trim();
    }

    await course.save();

    const populated = await Course.findById(course._id)
      .populate('category', 'name')
      .populate('teacher', 'name email role');

    res.status(200).json({
      success: true,
      message: 'Cập nhật khóa học thành công',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin lấy danh sách ghi danh (hỗ trợ lọc ?status=pending|approved & ?courseId=...)
 * @route   GET /api/admin/enrollments
 * @access  Private (Admin)
 */
export const getAdminEnrollments = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, courseId } = req.query;
    const filter: Record<string, unknown> = {};

    if (status === 'pending') {
      filter.approvalStatus = 'pending';
    } else if (status === 'approved') {
      filter.approvalStatus = { $ne: 'pending' };
    }

    if (typeof courseId === 'string' && courseId.trim()) {
      filter.course = courseId.trim();
    }

    const enrollments = await Enrollment.find(filter)
      .populate('student', 'name email avatar isBlocked role')
      .populate({
        path: 'course',
        select: 'title category teacher',
        populate: [
          { path: 'category', select: 'name' },
          { path: 'teacher', select: 'name email' },
        ],
      })
      .sort({ createdAt: -1 });

    const valid = enrollments
      .filter((e) => Boolean(e.student) && Boolean(e.course))
      .map((e) => ({
        ...e.toObject(),
        approvalStatus: e.approvalStatus || 'approved',
      }));

    res.status(200).json({
      success: true,
      count: valid.length,
      data: valid,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin thêm trực tiếp học viên vào khóa học (duyệt ngay)
 * @route   POST /api/admin/courses/:courseId/enrollments
 * @access  Private (Admin)
 */
export const adminEnrollStudent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const courseId = String(req.params.courseId);
    const { studentId, email } = req.body;

    const course = await Course.findById(courseId);
    if (!course) {
      return next(new ErrorResponse('Không tìm thấy khóa học', 404));
    }

    let student = null;
    if (studentId) {
      student = await User.findById(studentId).select('-password');
    } else if (email && typeof email === 'string') {
      student = await User.findOne({ email: email.toLowerCase().trim() }).select(
        '-password'
      );
    }

    if (!student) {
      return next(new ErrorResponse('Không tìm thấy tài khoản học viên', 404));
    }

    if (student.role !== 'student') {
      return next(
        new ErrorResponse('Chỉ có thể ghi danh tài khoản có vai trò Học viên', 400)
      );
    }

    const existing = await Enrollment.findOne({
      course: courseId,
      student: student._id,
    });

    if (existing) {
      if (existing.approvalStatus === 'pending') {
        existing.approvalStatus = 'approved';
        existing.enrolledAt = new Date();
        await existing.save();

        const populated = await Enrollment.findById(existing._id)
          .populate('student', 'name email avatar isBlocked')
          .populate('course', 'title');

        res.status(200).json({
          success: true,
          message: 'Đã duyệt yêu cầu ghi danh có sẵn của học viên',
          data: populated,
        });
        return;
      }
      return next(new ErrorResponse('Học viên này đã ghi danh vào khóa học rồi', 400));
    }

    const enrollment = await Enrollment.create({
      student: student._id,
      course: courseId,
      approvalStatus: 'approved',
      enrolledAt: new Date(),
    });

    const populated = await Enrollment.findById(enrollment._id)
      .populate('student', 'name email avatar isBlocked')
      .populate('course', 'title');

    res.status(201).json({
      success: true,
      message: `Đã thêm học viên ${student.name} vào khóa học`,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin duyệt yêu cầu ghi danh đang chờ
 * @route   PATCH /api/admin/enrollments/:id/approve
 * @access  Private (Admin)
 */
export const approveEnrollment = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const enrollment = await Enrollment.findById(id);
    if (!enrollment) {
      return next(new ErrorResponse('Không tìm thấy yêu cầu ghi danh', 404));
    }

    enrollment.approvalStatus = 'approved';
    enrollment.enrolledAt = new Date();
    await enrollment.save();

    const populated = await Enrollment.findById(enrollment._id)
      .populate('student', 'name email avatar')
      .populate('course', 'title');

    res.status(200).json({
      success: true,
      message: 'Đã phê duyệt yêu cầu ghi danh',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin từ chối yêu cầu hoặc hủy ghi danh học viên khỏi khóa học
 * @route   DELETE /api/admin/enrollments/:id
 * @access  Private (Admin)
 */
export const deleteEnrollmentByAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const enrollment = await Enrollment.findById(id);
    if (!enrollment) {
      return next(new ErrorResponse('Không tìm thấy bản ghi ghi danh', 404));
    }

    const wasApproved = enrollment.approvalStatus !== 'pending';
    if (wasApproved) {
      const [assignments, quizzes] = await Promise.all([
        Assignment.find({ course: enrollment.course }).select('_id'),
        Quiz.find({ course: enrollment.course }).select('_id'),
      ]);
      const assignmentIds = assignments.map((a) => a._id);
      const quizIds = quizzes.map((q) => q._id);

      await Promise.all([
        assignmentIds.length > 0
          ? Submission.deleteMany({
              assignment: { $in: assignmentIds },
              student: enrollment.student,
            })
          : Promise.resolve(),
        quizIds.length > 0
          ? QuizAttempt.deleteMany({
              quiz: { $in: quizIds },
              student: enrollment.student,
            })
          : Promise.resolve(),
      ]);
    }

    await enrollment.deleteOne();

    res.status(200).json({
      success: true,
      message: wasApproved
        ? 'Đã hủy ghi danh học viên khỏi khóa học'
        : 'Đã từ chối yêu cầu đăng ký khóa học',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};
