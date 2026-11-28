import React, { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../api/adminApi';
import { useAuth } from '../../context/useAuth';
import { useToast } from '../../components/Toast';
import type { User, Role } from '../../types';
import {
  Users,
  Search,
  Lock,
  Unlock,
  Loader2,
  AlertTriangle,
  ShieldCheck,
  Briefcase,
  GraduationCap,
  Filter,
} from 'lucide-react';

export const AdminUserManagement: React.FC = () => {
  const { user: currentAdmin } = useAuth();
  const { success, error: showError } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Modal xác nhận khóa / mở khóa
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const loadUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await adminApi.getAllUsers({
        role: roleFilter,
        search: searchTerm,
      });
      setUsers(data);
    } catch {
      showError('Không thể tải danh sách người dùng từ hệ thống.');
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, searchTerm, showError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleConfirmToggleBlock = async () => {
    if (!targetUser) return;

    if (currentAdmin?._id === targetUser._id) {
      showError('Bạn không thể tự khóa tài khoản quản trị của chính mình!');
      setTargetUser(null);
      return;
    }

    try {
      setIsProcessing(true);
      const updated = await adminApi.toggleBlockUser(targetUser._id);

      if (updated.isBlocked) {
        success('Đã khóa tài khoản', `Tài khoản ${targetUser.name} đã bị tạm ngưng truy cập.`);
      } else {
        success('Đã mở khóa tài khoản', `Tài khoản ${targetUser.name} đã hoạt động trở lại.`);
      }

      setUsers((prev) =>
        prev.map((u) => (u._id === updated._id ? { ...u, isBlocked: updated.isBlocked } : u))
      );
      setTargetUser(null);
    } catch {
      showError('Cập nhật trạng thái thất bại. Vui lòng thử lại!');
    } finally {
      setIsProcessing(false);
    }
  };

  const renderRoleBadge = (role: Role) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldCheck className="w-3.5 h-3.5 mr-1 text-rose-600" />
            Quản trị viên
          </span>
        );
      case 'teacher':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Briefcase className="w-3.5 h-3.5 mr-1 text-indigo-600" />
            Giảng viên
          </span>
        );
      case 'student':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <GraduationCap className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Học viên
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 mb-2">
          <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
          Khu vực Quản trị Admin
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Quản lý Người dùng
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Xem danh sách, tìm kiếm và kiểm soát quyền truy cập của toàn bộ người dùng trong hệ thống.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="mb-6 bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative max-w-md w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Tìm theo họ tên hoặc email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Role Filter Selector */}
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-600">Vai trò:</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">Tất cả người dùng</option>
            <option value="student">Học viên (Student)</option>
            <option value="teacher">Giảng viên (Teacher)</option>
            <option value="admin">Quản trị viên (Admin)</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Tổng cộng: {users.length} tài khoản
          </span>
        </div>

        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center">
            <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
            <p className="mt-3 text-sm text-slate-500">Đang tải danh sách người dùng...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="py-14 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-base font-bold text-slate-700">Không tìm thấy người dùng nào</p>
            <p className="text-xs text-slate-400 mt-1">Hãy thử tìm với từ khóa hoặc bộ lọc khác.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Avatar & Họ tên</th>
                  <th className="py-3.5 px-6">Email</th>
                  <th className="py-3.5 px-6">Vai trò</th>
                  <th className="py-3.5 px-6">Trạng thái</th>
                  <th className="py-3.5 px-6">Ngày tham gia</th>
                  <th className="py-3.5 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => {
                  const isCurrentAdmin = currentAdmin?._id === u._id;

                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70 transition">
                      {/* Avatar & Name */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0 border border-indigo-200">
                            {u.avatar ? (
                              <img src={u.avatar} alt={u.name} className="w-full h-full rounded-full object-cover" />
                            ) : (
                              u.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 leading-snug">
                              {u.name}
                              {isCurrentAdmin && (
                                <span className="ml-2 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                                  Bạn
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-400 font-mono">ID: {u._id.slice(-6)}</p>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-4 px-6 text-slate-600">{u.email}</td>

                      {/* Role */}
                      <td className="py-4 px-6">{renderRoleBadge(u.role)}</td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        {u.isBlocked ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <Lock className="w-3 h-3 mr-1" />
                            Đã khóa
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Unlock className="w-3 h-3 mr-1" />
                            Hoạt động
                          </span>
                        )}
                      </td>

                      {/* Joined Date */}
                      <td className="py-4 px-6 text-xs text-slate-500 whitespace-nowrap">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '—'}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        {isCurrentAdmin ? (
                          <span className="text-xs text-slate-400 italic">Tài khoản của bạn</span>
                        ) : (
                          <button
                            onClick={() => setTargetUser(u)}
                            className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                              u.isBlocked
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            }`}
                          >
                            {u.isBlocked ? (
                              <>
                                <Unlock className="w-3.5 h-3.5 mr-1" />
                                Mở khóa tài khoản
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 mr-1" />
                                Khóa tài khoản
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL XÁC NHẬN KHÓA / MỞ KHÓA ================= */}
      {targetUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
                targetUser.isBlocked ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
              }`}
            >
              {targetUser.isBlocked ? <Unlock className="w-6 h-6" /> : <AlertTriangle className="w-6 h-6" />}
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center">
              {targetUser.isBlocked ? 'Xác nhận mở khóa tài khoản' : 'Xác nhận khóa tài khoản'}
            </h3>

            <p className="mt-2 text-sm text-slate-500 text-center leading-relaxed">
              {targetUser.isBlocked ? (
                <>
                  Bạn có chắc chắn muốn mở khóa cho tài khoản <strong className="text-slate-800">{targetUser.name}</strong> ({targetUser.email})? Người dùng này sẽ có thể đăng nhập lại vào hệ thống.
                </>
              ) : (
                <>
                  Bạn có chắc chắn muốn khóa tài khoản <strong className="text-slate-800">{targetUser.name}</strong> ({targetUser.email})? Người dùng này sẽ bị chặn đăng nhập ngay lập tức.
                </>
              )}
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                type="button"
                onClick={() => setTargetUser(null)}
                disabled={isProcessing}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleBlock}
                disabled={isProcessing}
                className={`flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 ${
                  targetUser.isBlocked
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                    : 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'
                }`}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    Đang xử lý...
                  </>
                ) : targetUser.isBlocked ? (
                  'Mở khóa ngay'
                ) : (
                  'Khóa tài khoản'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserManagement;
