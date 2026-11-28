import React from 'react';
import { useAuth } from '../../context/useAuth';
import { ShieldCheck, Users, BookOpen, Layers, Settings, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 mb-3">
          <ShieldCheck className="w-4 h-4 text-rose-600" />
          Khu vực Quản trị Hệ thống
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Bảng điều khiển Quản trị (Admin)
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Chào mừng Quản trị viên <span className="font-semibold text-slate-800">{user?.name}</span>
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <Link
          to="/admin/users"
          className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm hover:shadow-md transition flex items-center space-x-4"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Người dùng</p>
            <p className="text-xl font-bold text-slate-800">Quản lý User</p>
          </div>
        </Link>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Khóa học</p>
            <p className="text-xl font-bold text-slate-800">Tất cả lớp học</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Danh mục</p>
            <p className="text-xl font-bold text-slate-800">Phân loại môn</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase">Hệ thống</p>
            <p className="text-xl font-bold text-slate-800">Trạng thái API: OK</p>
          </div>
        </div>
      </div>

      {/* Quick Action Box */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 rounded-2xl text-white p-8">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold mb-2">Quản trị người dùng & khóa học</h2>
          <p className="text-slate-300 text-sm mb-6">
            Bạn có toàn quyền xem danh sách tài khoản, khóa hoặc mở khóa tài khoản người dùng vi phạm quy định, cũng như quản lý toàn diện các khóa học trong hệ thống.
          </p>
          <Link
            to="/admin/users"
            className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-900 bg-white hover:bg-slate-100 transition shadow-sm"
          >
            Quản lý người dùng ngay
            <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
