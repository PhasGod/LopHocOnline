import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import type { Role } from '../types';
import {
  GraduationCap,
  Home as HomeIcon,
  LayoutDashboard,
  BookOpen,
  Compass,
  Calendar,
  Briefcase,
  FileText,
  PlusCircle,
  ShieldCheck,
  Users,
  Layers,
  LogOut,
  Menu,
  X,
  PanelLeftOpen,
  PanelLeftClose,
  type LucideIcon,
} from 'lucide-react';

interface SidebarLayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const currentYear = new Date().getFullYear();

const ROLE_META: Record<
  Role,
  { portalTitle: string; roleLabel: string; badgeClass: string }
> = {
  student: {
    portalTitle: 'Cổng Học viên',
    roleLabel: 'Học viên',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  teacher: {
    portalTitle: 'Cổng Giảng viên',
    roleLabel: 'Giảng viên',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  admin: {
    portalTitle: 'Cổng Quản trị',
    roleLabel: 'Quản trị viên',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
};

const getNavItemsByRole = (role: Role): NavItem[] => {
  switch (role) {
    case 'teacher':
      return [
        { to: '/', label: 'Trang chủ', icon: HomeIcon, end: true },
        { to: '/teacher/dashboard', label: 'Lớp học của tôi', icon: Briefcase },
        { to: '/teacher/courses/new', label: 'Tạo khóa học mới', icon: PlusCircle },
        { to: '/teacher/assignments', label: 'Quản lý bài tập', icon: FileText },
        { to: '/courses', label: 'Danh mục khóa học', icon: Compass },
      ];
    case 'admin':
      return [
        { to: '/', label: 'Trang chủ', icon: HomeIcon, end: true },
        { to: '/admin', label: 'Tổng quan Quản trị', icon: ShieldCheck, end: true },
        { to: '/admin/users', label: 'Quản lý người dùng', icon: Users },
        { to: '/admin/categories', label: 'Quản lý danh mục', icon: Layers },
        { to: '/admin/courses', label: 'Tất cả khóa học', icon: BookOpen },
        { to: '/teacher/assignments', label: 'Quản lý bài tập', icon: FileText },
      ];
    case 'student':
    default:
      return [
        { to: '/', label: 'Trang chủ', icon: HomeIcon, end: true },
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/my-courses', label: 'Khóa học của tôi', icon: BookOpen },
        { to: '/courses', label: 'Khám phá khóa học', icon: Compass },
        { to: '/calendar', label: 'Lịch học (Calendar)', icon: Calendar },
      ];
  }
};

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    if (saved !== null) return saved === 'true';
    const legacy = localStorage.getItem('student_sidebar_collapsed');
    return legacy === null ? true : legacy === 'true';
  });

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/', { replace: true });
  };

  const role: Role = user?.role || 'student';
  const roleMeta = ROLE_META[role];
  const navItems = getNavItemsByRole(role);

  const compact = isCollapsed && !mobileOpen;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center text-sm transition-colors ${
      compact
        ? 'justify-center p-3 rounded-lg'
        : 'space-x-3 px-3.5 py-2.5 rounded-l-lg rounded-r-none'
    } ${
      isActive
        ? 'bg-blue-50 text-blue-700 font-semibold border-r-2 border-blue-600'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium'
    }`;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC] font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-40 bg-white border-b border-slate-200 text-slate-900 px-4 h-14 flex items-center justify-between shadow-sm">
        <Link to="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-sm text-blue-600 tracking-tight leading-tight">
              LopHocOnline
            </span>
            <span className="text-[10px] text-slate-500 leading-tight">
              {roleMeta.portalTitle}
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          aria-label="Mở menu điều hướng"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Modern Light Sidebar (Coursera & Linear Style) */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 md:z-30 h-screen shrink-0 bg-white border-r border-slate-200 text-slate-900 flex flex-col justify-between transition-all duration-200 ${
          compact ? 'w-64 md:w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className={`${compact ? 'p-3' : 'p-4'} space-y-5 overflow-y-auto`}>
          {/* Logo & Collapse/Expand Button */}
          <div
            className={`flex items-center ${
              compact ? 'flex-col gap-3' : 'justify-between px-1'
            }`}
          >
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              title={`LopHocOnline · ${roleMeta.portalTitle}`}
              className={`flex items-center ${compact ? 'justify-center' : 'space-x-2.5'}`}
            >
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              {!compact && (
                <div>
                  <span className="font-bold text-base text-blue-600 tracking-tight block leading-tight">
                    LopHocOnline
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {roleMeta.portalTitle}
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={handleToggleCollapse}
              title={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              aria-label={
                isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'
              }
              className="hidden md:inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-5 h-5" />
              ) : (
                <PanelLeftClose className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Account Card */}
          <NavLink
            to="/account"
            onClick={() => setMobileOpen(false)}
            title={`Account · ${user?.name || 'Hồ sơ cá nhân'} (${roleMeta.roleLabel})`}
            className={({ isActive }) =>
              `flex items-center rounded-xl border transition-colors ${
                compact ? 'justify-center p-2' : 'space-x-3 p-3'
              } ${
                isActive
                  ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-sm'
                  : 'bg-slate-50 border-slate-200/90 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'bg-blue-50 text-blue-600 border border-blue-200'
                  }`}
                >
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user?.name?.charAt(0).toUpperCase() || 'U'
                  )}
                </div>
                {!compact && (
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {user?.name}
                    </p>
                    <span
                      className={`mt-0.5 inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold border ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.roleLabel}
                    </span>
                  </div>
                )}
              </>
            )}
          </NavLink>

          {/* Main Role Navigation */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  title={item.label}
                  className={linkClass}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  {!compact && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Logout */}
        <div className={`${compact ? 'p-3' : 'p-4'} border-t border-slate-200`}>
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className={`w-full flex items-center rounded-lg text-sm font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors ${
              compact ? 'justify-center p-3' : 'space-x-3 px-3.5 py-2.5'
            }`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!compact && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#F8FAFC]">
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4">
            © {currentYear} LopHocOnline · {roleMeta.portalTitle}.
          </div>
        </footer>
      </div>
    </div>
  );
};

export default SidebarLayout;
