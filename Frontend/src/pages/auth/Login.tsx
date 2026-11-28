import React, { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2, GraduationCap, ArrowRight } from 'lucide-react';
import { AxiosError } from 'axios';

export const Login: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Luôn chuyển hướng người dùng về Trang chủ ('/') sau khi đăng nhập thành công
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const validateForm = (): boolean => {
    const errors: { email?: string; password?: string } = {};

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
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const axiosErr = err as AxiosError<{ message?: string; error?: string }>;
      const msg =
        axiosErr.response?.data?.error ||
        axiosErr.response?.data?.message ||
        'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin tài khoản!';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper điền nhanh tài khoản mẫu để kiểm thử
  const handleFillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('123456');
    setFormErrors({});
    setServerError(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-white p-8 sm:p-10 rounded-2xl shadow-xl shadow-slate-200/70 border border-slate-100">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-300">
            <GraduationCap className="w-8 h-8" />
          </div>
          <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Chào mừng trở lại!
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Đăng nhập vào hệ thống học tập <span className="font-semibold text-indigo-600">LopHocOnline</span>
          </p>
        </div>

        {/* Thông báo lỗi từ Server */}
        {serverError && (
          <div className="flex items-start p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm animate-shake">
            <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 font-medium">{serverError}</div>
          </div>
        )}

        {/* Form Đăng nhập */}
        <form className="mt-6 space-y-5" onSubmit={handleSubmit} noValidate>
          {/* Email */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5" htmlFor="email">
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
              <p className="mt-1.5 text-xs text-rose-600 font-medium flex items-center">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                {formErrors.email}
              </p>
            )}
          </div>

          {/* Mật khẩu */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-semibold text-slate-700" htmlFor="password">
                Mật khẩu
              </label>
              <a
                href="#forgot-password"
                onClick={(e) => {
                  e.preventDefault();
                  alert('Vui lòng liên hệ quản trị viên hệ thống để đặt lại mật khẩu.');
                }}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
              >
                Quên mật khẩu?
              </a>
            </div>
            <div className="relative rounded-xl shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-5 h-5" />
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Nhập tối thiểu 6 ký tự"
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
              <p className="mt-1.5 text-xs text-rose-600 font-medium flex items-center">
                <AlertCircle className="w-3.5 h-3.5 mr-1" />
                {formErrors.password}
              </p>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 flex items-center justify-center py-3 px-4 border border-transparent rounded-xl shadow-md shadow-indigo-200 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition duration-150"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Đang xử lý đăng nhập...
              </>
            ) : (
              <>
                Đăng nhập
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </button>
        </form>

        {/* Nút kiểm thử tài khoản mẫu */}
        <div className="pt-2 border-t border-slate-100">
          <p className="text-xs text-center text-slate-400 font-medium mb-2.5">
            Điền nhanh tài khoản kiểm thử:
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleFillDemo('student@example.com')}
              className="py-1.5 px-2 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
            >
              Học viên
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo('teacher@example.com')}
              className="py-1.5 px-2 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition"
            >
              Giảng viên
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo('admin@example.com')}
              className="py-1.5 px-2 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition"
            >
              Admin
            </button>
          </div>
        </div>

        {/* Footer chuyển sang trang đăng ký */}
        <div className="text-center text-sm text-slate-600">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-bold text-indigo-600 hover:text-indigo-500 hover:underline">
            Đăng ký ngay
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
