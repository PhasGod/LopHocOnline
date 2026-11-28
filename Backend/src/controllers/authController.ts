import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import ErrorResponse from '../utils/errorResponse';

// Hàm helper sinh JWT token
const generateToken = (id: string, role: string): string => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET || 'your_jwt_secret_key_123456',
    { expiresIn: '7d' }
  );
};

/**
 * @desc    Đăng ký tài khoản người dùng mới
 * @route   POST /api/auth/register
 * @access  Public
 */
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { name, email, password, role } = req.body;

    // Kiểm tra các trường bắt buộc
    if (!name || !email || !password) {
      return next(new ErrorResponse('Vui lòng cung cấp đầy đủ tên, email và mật khẩu', 400));
    }

    // Kiểm tra xem email đã tồn tại hay chưa
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return next(new ErrorResponse('Địa chỉ email này đã được sử dụng', 400));
    }

    // Chỉ cho phép đăng ký vai trò 'student' hoặc 'teacher' (admin được cấu hình nội bộ)
    const assignedRole = role === 'teacher' ? 'teacher' : 'student';

    // Tạo người dùng mới
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: assignedRole,
    });

    const token = generateToken(user._id.toString(), user.role);

    res.status(201).json({
      status: 'success',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Đăng nhập hệ thống & nhận Bearer Token
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new ErrorResponse('Vui lòng cung cấp email và mật khẩu', 400));
    }

    // Tìm người dùng và lấy thêm trường password
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return next(new ErrorResponse('Email hoặc mật khẩu không chính xác', 401));
    }

    // Kiểm tra trạng thái tài khoản
    if (user.isBlocked) {
      return next(
        new ErrorResponse('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên', 403)
      );
    }

    // Kiểm tra mật khẩu khớp
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return next(new ErrorResponse('Email hoặc mật khẩu không chính xác', 401));
    }

    const token = generateToken(user._id.toString(), user.role);

    res.status(200).json({
      status: 'success',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy thông tin tài khoản hiện tại từ token (khôi phục phiên đăng nhập)
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(new ErrorResponse('Không tìm thấy thông tin tài khoản', 401));
    }

    res.status(200).json({
      status: 'success',
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
};
