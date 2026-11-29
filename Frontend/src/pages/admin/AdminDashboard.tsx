import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { adminApi } from '../../api/adminApi';
import { useToast } from '../../components/Toast';
import type { AdminStats } from '../../types';
import {
  ShieldCheck,
  Users,
  BookOpen,
  Layers,
  Clock,
  ArrowRight,
  Loader2,
  FileText,
  UserCheck,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const { error: showError } = useToast();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadStats = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await adminApi.getStats();
      setStats(data);
    } catch {
      showError('Không thể tải số liệu thống kê quản trị.');
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (isLoading) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Đang tải thống kê hệ thống...
        </p>
      </div>
    );
  }

  const pendingCount = stats?.enrollments.pending || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 mb-3">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            Khu vực Quản trị Hệ thống
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Bảng điều khiển Quản trị (Admin)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Chào mừng Quản trị viên{' '}
            <span className="font-semibold text-slate-900">{user?.name}</span>, theo dõi số liệu và phê duyệt yêu cầu toàn hệ thống tại đây.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/courses?tab=pending"
            className="inline-flex items-center px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow transition-all"
          >
            <Clock className="w-4 h-4 mr-2" />
            Duyệt ghi danh ({pendingCount})
          </Link>
          <Link
            to="/admin/users"
            className="inline-flex items-center px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-all"
          >
            <Users className="w-4 h-4 mr-2" />
            Quản lý User
          </Link>
        </div>
      </div>

      {/* Pending Enrollment Alert */}
      {pendingCount > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Clock className="w-5 h-5 text-amber-700 shrink-0" />
            <p className="text-sm font-medium text-amber-900">
              Hiện có <strong>{pendingCount}</strong> yêu cầu đăng ký khóa học của Học viên đang chờ Admin phê duyệt.
            </p>
          </div>
          <Link
            to="/admin/courses?tab=pending"
            className="inline-flex items-center text-xs font-bold text-amber-800 hover:underline shrink-0"
          >
            Xem &amp; Duyệt ngay
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>
      )}

      {/* Real-time Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <Link
          to="/admin/users"
          className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow flex items-center space-x-4"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Người dùng</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {stats?.users.total || 0}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {stats?.users.students || 0} SV · {stats?.users.teachers || 0} GV ·{' '}
              {stats?.users.blocked || 0} Khóa
            </p>
          </div>
        </Link>

        <Link
          to="/admin/courses"
          className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow flex items-center space-x-4"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Khóa học</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {stats?.courses || 0} Lớp
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {stats?.assessments.assignments || 0} BT · {stats?.assessments.quizzes || 0} Quiz
            </p>
          </div>
        </Link>

        <Link
          to="/admin/courses?tab=pending"
          className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow flex items-center space-x-4"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Ghi danh</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {stats?.enrollments.approved || 0} Đã duyệt
            </p>
            <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
              {pendingCount} yêu cầu chờ duyệt
            </p>
          </div>
        </Link>

        <Link
          to="/admin/categories"
          className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-shadow flex items-center space-x-4"
        >
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Danh mục</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {stats?.categories || 0} Môn
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Phân loại khóa học</p>
          </div>
        </Link>
      </div>

      {/* Recent Activity Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Users */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <h2 className="text-sm font-bold text-slate-900 flex items-center">
              <Users className="w-4 h-4 mr-2 text-blue-600" />
              Người dùng mới gần đây
            </h2>
            <Link to="/admin/users" className="text-xs font-semibold text-blue-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(stats?.recentUsers || []).length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">Chưa có dữ liệu.</p>
            ) : (
              stats!.recentUsers.map((u) => (
                <div key={u._id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{u.name}</p>
                    <p className="text-xs text-slate-500 truncate">{u.email}</p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                      u.role === 'admin'
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : u.role === 'teacher'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {u.role === 'admin'
                      ? 'Admin'
                      : u.role === 'teacher'
                      ? 'Giảng viên'
                      : 'Học viên'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Courses */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <h2 className="text-sm font-bold text-slate-900 flex items-center">
              <FileText className="w-4 h-4 mr-2 text-blue-600" />
              Khóa học mới tạo gần đây
            </h2>
            <Link to="/admin/courses" className="text-xs font-semibold text-blue-600 hover:underline">
              Quản lý khóa học →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(stats?.recentCourses || []).length === 0 ? (
              <p className="p-6 text-sm text-slate-500 text-center">Chưa có khóa học nào.</p>
            ) : (
              stats!.recentCourses.map((c) => {
                const teacherName =
                  typeof c.teacher === 'object' && c.teacher ? c.teacher.name : 'Giảng viên';
                const catName =
                  typeof c.category === 'object' && c.category ? c.category.name : 'Chung';
                return (
                  <div key={c._id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{c.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        GV: {teacherName} · {catName}
                      </p>
                    </div>
                    <span className="text-xs text-slate-500 shrink-0">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : ''}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
