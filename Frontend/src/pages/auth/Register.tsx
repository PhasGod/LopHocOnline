import React, { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import type { Role } from '../../types';
import {
  User as UserIcon,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  GraduationCap,
  BookOpen,
  Briefcase,
  ArrowRight,
} from 'lucide-react';
import { AxiosError } from 'axios';

export const Register: React.FC = () => {
  const { register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [showPassword, setShowPassword] = useState(false);

  const [formErrors, setFormErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Nếu đã đăng nhập, tự động chuyển về trang chủ
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const validateForm = (): boolean => {
    const errors: {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    if (!name.trim()) {
      errors.name = 'Vui lòng nhập họ và tên';
    } else if (name.trim().length < 2) {
      errors.name = 'Họ và tên phải có ít nhất 2 ký tự';
    }

    if (!email.trim()) {
      errors.email = 'Vui lòng nhập địa chỉ email';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Địa chỉ email không đúng định dạng';
    }

    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu';
    } else if (password.length < 6) {
      errors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Vui lòng xác nhận lại mật khẩu';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await register(name.trim(), email.trim(), password, role);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ message?: string; error?: string }>;
      const msg =
        axiosErr.response?.data?.error ||
        axiosErr.response?.data?.message ||
        'Đăng ký tài khoản thất bại. Vui lòng thử lại!';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-lg space-y-7 bg-white p-8 sm:p-10 rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-100">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-300">
            <GraduationCap className="w-8 h-8" />
          </div>
          <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Tạo tài khoản mới
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Bắt đầu hành trình học tập và giảng dạy tại <span className="font-semibold text-indigo-600">LopHocOnline</span>
          </p>
        </div>

        {/* Thông báo lỗi từ Server */}
        {serverError && (
          <div className="flex items-start p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 font-medium">{serverError}</div>
          </div>
        )}

        {/* Form Đăng ký */}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          {/* Lựa chọn vai trò (Role Selection Cards) */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Bạn tham gia với vai trò:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('student')}
                className={`flex flex-col items-center justify-center p-3.5 rounded-xl border-2 transition ${
                  role === 'student'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white text-slate-600'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center mb-1.5 ${
                    role === 'student' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold">Học viên</span>
                <span className="text-[11px] text-slate-400 mt-0.5">Tham gia & nộp bài</span>
              </button>

              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`flex flex-col items-center justify-center p-3.5 rounded-xl border-2 transition ${
                  role === 'teacher'
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-700 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white text-slate-600'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center mb-1.5 ${
                    role === 'teacher' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Briefcase className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold">Giảng viên</span>
                <span className="text-[11px] text-slate-400 mt-0.5">Mở lớp & chấm điểm</span>
              </button>
            </div>
          </div>

          {/* Tên đầy đủ */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="name">
              Họ và tên
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <UserIcon className="w-5 h-5" />
              </div>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (formErrors.name) setFormErrors({ ...formErrors, name: undefined });
                }}
                className={`block w-full pl-11 pr-4 py-2.5 sm:text-sm rounded-xl border bg-slate-50/60 focus:bg-white focus:outline-none transition duration-150 ${
                  formErrors.name
                    ? 'border-rose-300 text-rose-900 focus:ring-2 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-200 text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'
                }`}
              />
            </div>
            {formErrors.name && (
              <p className="mt-1 text-xs text-rose-600 font-medium flex items-center">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                {formErrors.name}
              </p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="email">
              Địa chỉ Email
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-5 h-5" />
              </div>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (formErrors.email) setFormErrors({ ...formErrors, email: undefined });
                }}
                className={`block w-full pl-11 pr-4 py-2.5 sm:text-sm rounded-xl border bg-slate-50/60 focus:bg-white focus:outline-none transition duration-150 ${
                  formErrors.email
                    ? 'border-rose-300 text-rose-900 focus:ring-2 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-200 text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'
                }`}
              />
            </div>
            {formErrors.email && (
              <p className="mt-1 text-xs text-rose-600 font-medium flex items-center">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                {formErrors.email}
              </p>
            )}
          </div>

          {/* Mật khẩu */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="password">
              Mật khẩu
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-5 h-5" />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Ít nhất 6 ký tự"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (formErrors.password) setFormErrors({ ...formErrors, password: undefined });
                }}
                className={`block w-full pl-11 pr-11 py-2.5 sm:text-sm rounded-xl border bg-slate-50/60 focus:bg-white focus:outline-none transition duration-150 ${
                  formErrors.password
                    ? 'border-rose-300 text-rose-900 focus:ring-2 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-200 text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {formErrors.password && (
              <p className="mt-1 text-xs text-rose-600 font-medium flex items-center">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                {formErrors.password}
              </p>
            )}
          </div>

          {/* Xác nhận Mật khẩu */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1" htmlFor="confirmPassword">
              Xác nhận Mật khẩu
            </label>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-5 h-5" />
              </div>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (formErrors.confirmPassword)
                    setFormErrors({ ...formErrors, confirmPassword: undefined });
                }}
                className={`block w-full pl-11 pr-4 py-2.5 sm:text-sm rounded-xl border bg-slate-50/60 focus:bg-white focus:outline-none transition duration-150 ${
                  formErrors.confirmPassword
                    ? 'border-rose-300 text-rose-900 focus:ring-2 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-200 text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500'
                }`}
              />
            </div>
            {formErrors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-600 font-medium flex items-center">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                {formErrors.confirmPassword}
              </p>
            )}
          </div>

          {/* Nút gửi Đăng ký */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-3 flex items-center justify-center py-3 px-4 border border-transparent rounded-xl shadow-md shadow-indigo-200 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition duration-150"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Đang tạo tài khoản...
              </>
            ) : (
              <>
                Hoàn tất đăng ký
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </button>
        </form>

        {/* Footer chuyển sang trang đăng nhập */}
        <div className="text-center text-sm text-slate-600 pt-2 border-t border-slate-100">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-bold text-indigo-600 hover:text-indigo-500 hover:underline">
            Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
