import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import type { Role } from '../types';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  excludeRoles?: Role[];
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  excludeRoles,
  children,
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  // 1. Hiển thị màn hình Loading Spinner trong khi đang khôi phục phiên đăng nhập
  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className="relative flex items-center justify-center">
          {/* Vòng quay hiệu ứng loading */}
          <div className="w-14 h-14 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        </div>
        <p className="mt-4 text-sm font-medium text-slate-600 tracking-wide animate-pulse">
          Đang xác thực thông tin tài khoản...
        </p>
      </div>
    );
  }

  // 2. Nếu chưa đăng nhập, chuyển hướng về trang /login
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  // 3. Nếu route có quy định loại trừ cụ thể vai trò hiện tại -> chuyển về trang chủ
  if (excludeRoles && excludeRoles.length > 0 && excludeRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  // 4. Kiểm tra quyền truy cập (Super Admin Privilege):
  // - Quản trị viên (admin) có đặc quyền truy cập tất cả các route trong hệ thống
  // - Các vai trò khác phải nằm trong danh sách allowedRoles. Nếu không khớp, chuyển hướng về trang chủ /
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role) && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  // 5. Cho phép hiển thị nội dung nếu đủ quyền hạn
  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
