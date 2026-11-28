import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { ShieldAlert, ArrowLeft, Home, LogOut } from 'lucide-react';

export const Unauthorized: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-slate-50 px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-100 p-8 text-center space-y-6">
        {/* Biểu tượng cảnh báo */}
        <div className="mx-auto w-20 h-20 rounded-full bg-rose-50 border-4 border-rose-100 flex items-center justify-center text-rose-600 animate-pulse">
          <ShieldAlert className="w-10 h-10" />
        </div>

        {/* Nội dung thông báo */}
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-rose-100 text-rose-800">
            Lỗi 403 - Cấm truy cập
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Bạn không có quyền truy cập
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            Trang hoặc tính năng này yêu cầu vai trò phân quyền đặc biệt mà tài khoản hiện tại của bạn{' '}
            {user && (
              <span className="font-semibold text-slate-700">
                ({user.name} - vai trò: {user.role})
              </span>
            )}{' '}
            không được cấp phép.
          </p>
        </div>

        {/* Các nút hành động */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold rounded-xl text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Quay lại
          </button>

          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-200 transition"
          >
            <Home className="w-4 h-4 mr-1.5" />
            Trang chủ
          </Link>

          <button
            onClick={handleLogout}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            Đổi tài khoản
          </button>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
