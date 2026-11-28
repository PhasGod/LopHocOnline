import { Request, Response, NextFunction } from 'express';
import User from '../models/User';
import Category from '../models/Category';
import Course from '../models/Course';
import ErrorResponse from '../utils/errorResponse';
import { IUser } from '../types';

/**
 * @desc    Admin lấy danh sách tất cả người dùng trong hệ thống (hỗ trợ lọc role, tìm kiếm name/email)
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
export const getAllUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { role, search, keyword, name, email } = req.query;
    const filter: Record<string, unknown> = {};

    // Lọc theo vai trò (role)
    if (typeof role === 'string' && role.trim() !== '') {
      const trimmedRole = role.trim();
      if (['student', 'teacher', 'admin'].includes(trimmedRole)) {
        filter.role = trimmedRole as IUser['role'];
      }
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
 * @desc    Xem danh sách tất cả các danh mục khóa học
 * @route   GET /api/admin/categories
 * @access  Private (Admin)
 */
export const getCategories = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories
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
