import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import type { Role } from '../types';
import {
  GraduationCap,
  LogOut,
  User as UserIcon,
  BookOpen,
  ShieldCheck,
  Briefcase,
  Menu,
  X,
  Compass,
  FileText,
  Users,
  Layers,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/', { replace: true });
  };

  // Trả về nhãn và màu sắc tương ứng cho từng vai trò
  const renderRoleBadge = (role: Role) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
            <ShieldCheck className="w-3 h-3 mr-1" />
            Quản trị viên
          </span>
        );
      case 'teacher':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200">
            <Briefcase className="w-3 h-3 mr-1" />
            Giảng viên
          </span>
        );
      case 'student':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <BookOpen className="w-3 h-3 mr-1" />
            Học viên
          </span>
        );
      default:
        return null;
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-150 ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 font-semibold'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center px-3 py-2.5 text-base font-medium rounded-lg transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 font-semibold'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <nav className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo & Navigation Links */}
          <div className="flex items-center">
            <Link
              to="/"
              className="flex items-center space-x-2.5 text-indigo-600 hover:text-indigo-700 transition"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-200">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-lg text-slate-800 tracking-tight leading-tight">
                  LopHoc<span className="text-indigo-600">Online</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium tracking-wide">
                  Học trực tuyến thông minh
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex md:items-center md:space-x-1 ml-8">
              <NavLink to="/" end className={navLinkClass}>
                Trang chủ
              </NavLink>

              {/* Danh mục khóa học: Hiển thị cho Khách chưa đăng nhập, Học viên và Giảng viên */}
              {(!isAuthenticated || user?.role === 'student' || user?.role === 'teacher') && (
                <NavLink to="/courses" className={navLinkClass}>
                  <Compass className="w-4 h-4 mr-1.5" />
                  Danh mục khóa học
                </NavLink>
              )}

              {/* Menu động theo vai trò Student: Trang chủ, Danh mục khóa học, Khóa học của tôi */}
              {isAuthenticated && user?.role === 'student' && (
                <NavLink to="/my-courses" className={navLinkClass}>
                  <BookOpen className="w-4 h-4 mr-1.5" />
                  Khóa học của tôi
                </NavLink>
              )}

              {/* Menu động theo vai trò Teacher: Trang chủ, Danh mục khóa học, Lớp học của tôi, Quản lý bài tập */}
              {isAuthenticated && user?.role === 'teacher' && (
                <>
                  <NavLink to="/teacher/dashboard" className={navLinkClass}>
                    <Briefcase className="w-4 h-4 mr-1.5" />
                    Lớp học của tôi
                  </NavLink>
                  <NavLink to="/teacher/assignments" className={navLinkClass}>
                    <FileText className="w-4 h-4 mr-1.5" />
                    Quản lý bài tập
                  </NavLink>
                </>
              )}

              {/* Menu động theo vai trò Admin: Trang chủ, Quản lý người dùng, Quản lý danh mục */}
              {isAuthenticated && user?.role === 'admin' && (
                <>
                  <NavLink to="/admin/users" className={navLinkClass}>
                    <Users className="w-4 h-4 mr-1.5" />
                    Quản lý người dùng
                  </NavLink>
                  <NavLink to="/admin/categories" className={navLinkClass}>
                    <Layers className="w-4 h-4 mr-1.5" />
                    Quản lý danh mục
                  </NavLink>
                </>
              )}
            </div>
          </div>

          {/* Desktop Right Side: User Menu & Action Buttons */}
          <div className="hidden md:flex md:items-center md:space-x-3">
            {isAuthenticated && user ? (
              <div className="flex items-center space-x-3 bg-slate-50 border border-slate-200/80 rounded-full pl-3 pr-1.5 py-1">
                <Link
                  to="/account"
                  title="Tài khoản & Hồ sơ cá nhân"
                  className="flex items-center space-x-3 hover:opacity-80 transition"
                >
                  <div className="flex flex-col text-right">
                    <span className="text-sm font-semibold text-slate-800 leading-tight">
                      {user.name}
                    </span>
                    <div className="mt-0.5">{renderRoleBadge(user.role)}</div>
                  </div>

                  <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm border border-indigo-200 shadow-inner overflow-hidden">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      user.name.charAt(0).toUpperCase()
                    )}
                  </div>
                </Link>

                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-white rounded-full transition shadow-sm border border-transparent hover:border-slate-200"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 rounded-lg transition"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm shadow-indigo-200 transition"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>

          {/* Mobile hamburger button */}
          <div className="flex items-center md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-4 space-y-2">
          {isAuthenticated && user && (
            <div className="flex items-center space-x-3 pb-3 mb-2 border-b border-slate-100">
              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-base">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  user.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-slate-800">{user.name}</span>
                <span className="text-xs text-slate-500">{user.email}</span>
                <div className="mt-1">{renderRoleBadge(user.role)}</div>
              </div>
            </div>
          )}

          <NavLink
            to="/"
            end
            onClick={() => setMobileMenuOpen(false)}
            className={mobileNavLinkClass}
          >
            Trang chủ
          </NavLink>

          {/* Danh mục khóa học: Hiển thị cho Khách chưa đăng nhập, Student và Teacher */}
          {(!isAuthenticated || user?.role === 'student' || user?.role === 'teacher') && (
            <NavLink
              to="/courses"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <Compass className="w-4 h-4 mr-2" />
              Danh mục khóa học
            </NavLink>
          )}

          {/* Menu di động theo vai trò Student */}
          {isAuthenticated && user?.role === 'student' && (
            <NavLink
              to="/my-courses"
              onClick={() => setMobileMenuOpen(false)}
              className={mobileNavLinkClass}
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Khóa học của tôi
            </NavLink>
          )}

          {/* Menu di động theo vai trò Teacher */}
          {isAuthenticated && user?.role === 'teacher' && (
            <>
              <NavLink
                to="/teacher/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                <Briefcase className="w-4 h-4 mr-2" />
                Lớp học của tôi
              </NavLink>
              <NavLink
                to="/teacher/assignments"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                <FileText className="w-4 h-4 mr-2" />
                Quản lý bài tập
              </NavLink>
            </>
          )}

          {/* Menu di động theo vai trò Admin: Trang chủ, Quản lý người dùng, Quản lý danh mục */}
          {isAuthenticated && user?.role === 'admin' && (
            <>
              <NavLink
                to="/admin/users"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                <Users className="w-4 h-4 mr-2" />
                Quản lý người dùng
              </NavLink>
              <NavLink
                to="/admin/categories"
                onClick={() => setMobileMenuOpen(false)}
                className={mobileNavLinkClass}
              >
                <Layers className="w-4 h-4 mr-2" />
                Quản lý danh mục
              </NavLink>
            </>
          )}

          <div className="pt-2 border-t border-slate-100">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            ) : (
              <div className="flex flex-col space-y-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  <UserIcon className="w-4 h-4 mr-1.5" />
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition"
                >
                  Đăng ký tài khoản
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
