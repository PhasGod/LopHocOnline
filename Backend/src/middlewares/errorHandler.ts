import { Request, Response, NextFunction } from 'express';
import ErrorResponse from '../utils/errorResponse';

interface CustomError extends Error {
  statusCode?: number;
  code?: number;
  keyValue?: Record<string, any>;
  errors?: Record<string, { message: string }>;
  value?: any;
}

/**
 * Middleware xử lý lỗi tập trung chuẩn TypeScript
 */
const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error: CustomError = { ...err };
  error.message = err.message;

  // Log chi tiết lỗi ra console khi đang phát triển
  if (process.env.NODE_ENV !== 'production') {
    console.error('❌ [Error Log]:', err);
  }

  // 1. Mongoose Bad ObjectId (CastError)
  if (err.name === 'CastError') {
    const message = `Không tìm thấy tài nguyên với ID: ${err.value}`;
    error = new ErrorResponse(message, 404);
  }

  // 2. Mongoose Duplicate Key (Lỗi trùng lặp dữ liệu unique - mã lỗi 11000)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyValue || {}).join(', ');
    const message = `Dữ liệu bị trùng lặp: Trường '${fields}' đã tồn tại trong hệ thống.`;
    error = new ErrorResponse(message, 400);
  }

  // 3. Mongoose Validation Error (Lỗi xác thực dữ liệu đầu vào)
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors || {})
      .map((val) => val.message)
      .join('; ');
    error = new ErrorResponse(message, 400);
  }

  // 4. Lỗi JWT (JsonWebTokenError & TokenExpiredError)
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token xác thực không hợp lệ. Vui lòng đăng nhập lại.';
    error = new ErrorResponse(message, 401);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    error = new ErrorResponse(message, 401);
  }

  // Phản hồi lỗi chuẩn JSON
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Lỗi máy chủ nội bộ (Internal Server Error)',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

export default errorHandler;
