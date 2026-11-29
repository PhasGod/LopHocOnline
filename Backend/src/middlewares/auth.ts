import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import ErrorResponse from '../utils/errorResponse';
import { Role } from '../types';

interface DecodedToken {
  id: string;
  role?: string;
  iat?: number;
  exp?: number;
}

/**
 * Middleware bảo vệ route, yêu cầu người dùng phải xác thực qua JWT Bearer Token
 */
export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let token: string | undefined;

  // Lấy token từ header Authorization
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Kiểm tra nếu không có token
  if (!token) {
    return next(
      new ErrorResponse('Vui lòng đăng nhập để truy cập tài nguyên này', 401)
    );
  }

  try {
    // Giải mã token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your_jwt_secret_key_123456'
    ) as DecodedToken;

    // Tìm kiếm người dùng dựa trên ID trong payload
    const currentUser = await User.findById(decoded.id).select('-password');

    if (!currentUser) {
      return next(
        new ErrorResponse('Người dùng thuộc về token này không còn tồn tại', 401)
      );
    }

    if (currentUser.isBlocked) {
      return next(
        new ErrorResponse('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên', 403)
      );
    }

    // Gán thông tin người dùng vào req.user
    req.user = currentUser;
    next();
  } catch (error) {
    return next(
      new ErrorResponse('Token không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại', 401)
    );
  }
};

/**
 * Middleware xác thực tùy chọn: nếu có Bearer Token hợp lệ thì gán req.user, không có hoặc không hợp lệ vẫn cho qua
 */
export const optionalProtect = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your_jwt_secret_key_123456'
    ) as DecodedToken;

    const currentUser = await User.findById(decoded.id).select('-password');
    if (currentUser && !currentUser.isBlocked) {
      req.user = currentUser;
    }
  } catch {
    // Bỏ qua token không hợp lệ trên route public/optional
  }
  next();
};

/**
 * Middleware phân quyền theo vai trò (Role-based Authorization)
 * @param roles Danh sách các vai trò được phép truy cập
 */
export const authorize = (...roles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện thao tác này', 401)
      );
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `Người dùng với vai trò '${req.user.role}' không có quyền truy cập tài nguyên này`,
          403
        )
      );
    }

    next();
  };
};
