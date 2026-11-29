import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  Compass,
  Calendar,
  LogOut,
  Menu,
  X,
  PanelLeftOpen,
  PanelLeftClose,
} from 'lucide-react';

interface StudentLayoutProps {
  children: React.ReactNode;
}

const currentYear = new Date().getFullYear();

export const StudentLayout: React.FC<StudentLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const saved = localStorage.getItem('student_sidebar_collapsed');
    return saved === null ? true : saved === 'true';
  });

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('student_sidebar_collapsed', String(next));
      return next;
    });
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/', { replace: true });
  };

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      to: '/my-courses',
      label: 'Khóa học của tôi',
      icon: BookOpen,
    },
    {
      to: '/courses',
      label: 'Khám phá khóa học',
      icon: Compass,
    },
    {
      to: '/calendar',
      label: 'Lịch học (Calendar)',
      icon: Calendar,
    },
  ];

  // Trên mobile drawer luôn hiển thị đầy đủ label; trên desktop phụ thuộc isCollapsed
  const compact = isCollapsed && !mobileOpen;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center rounded-xl text-sm font-semibold transition-all ${
      compact ? 'justify-center p-3' : 'space-x-3 px-3.5 py-2.5'
    } ${
      isActive
        ? 'bg-white text-indigo-700 shadow-sm'
        : 'text-indigo-100 hover:bg-indigo-700/60 hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-40 bg-indigo-800 text-white px-4 h-14 flex items-center justify-between shadow-md">
        <Link to="/dashboard" className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="font-extrabold text-base tracking-tight">
            LopHocOnline
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg hover:bg-indigo-700 transition"
          aria-label="Mở menu học viên"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Canvas-style Left Global Sidebar (Collapsible Icon Rail <-> Full Width) */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 md:z-30 h-screen shrink-0 bg-gradient-to-b from-indigo-900 via-indigo-800 to-indigo-900 text-white flex flex-col justify-between transition-all duration-200 shadow-xl ${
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
              title="LopHocOnline - Trang chủ"
              className={`flex items-center ${compact ? 'justify-center' : 'space-x-2.5'}`}
            >
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center text-white shadow-inner shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              {!compact && (
                <div>
                  <span className="font-extrabold text-base tracking-tight block leading-tight">
                    LopHocOnline
                  </span>
                  <span className="text-[11px] text-indigo-200 font-medium">
                    Cổng Học viên
                  </span>
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={handleToggleCollapse}
              title={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              aria-label={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              className="hidden md:inline-flex items-center justify-center p-2 rounded-xl text-indigo-200 hover:text-white hover:bg-indigo-700/70 transition"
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
            title={`Account · ${user?.name || 'Hồ sơ cá nhân'}`}
            className={({ isActive }) =>
              `flex items-center rounded-2xl border transition ${
                compact ? 'justify-center p-2' : 'space-x-3 p-3'
              } ${
                isActive
                  ? 'bg-white text-slate-900 border-white shadow-md'
                  : 'bg-indigo-950/40 border-indigo-700/60 text-white hover:bg-indigo-700/50'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden ${
                    isActive
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-white/20 text-white'
                  }`}
                >
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user?.name?.charAt(0).toUpperCase() || 'S'
                  )}
                </div>
                {!compact && (
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{user?.name}</p>
                    <p
                      className={`text-[11px] truncate ${
                        isActive ? 'text-indigo-600 font-semibold' : 'text-indigo-200'
                      }`}
                    >
                      Account · Hồ sơ cá nhân
                    </p>
                  </div>
                )}
              </>
            )}
          </NavLink>

          {/* Main Navigation */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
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
        <div className={`${compact ? 'p-3' : 'p-4'} border-t border-indigo-700/60`}>
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className={`w-full flex items-center rounded-xl text-sm font-semibold text-rose-200 hover:bg-rose-600/20 hover:text-white transition ${
              compact ? 'justify-center p-3' : 'space-x-3 px-3.5 py-2.5'
            }`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!compact && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4">
            © {currentYear} LopHocOnline · Cổng học tập trực tuyến cho Học viên.
          </div>
        </footer>
      </div>
    </div>
  );
};

export default StudentLayout;
