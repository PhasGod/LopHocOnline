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
  Plus,
  Edit,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react';

export const AdminUserManagement: React.FC = () => {
  const { user: currentAdmin } = useAuth();
  const { success, error: showError } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Modal Tạo / Sửa tài khoản
  const [isUserModalOpen, setIsUserModalOpen] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formName, setFormName] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formRole, setFormRole] = useState<Role>('student');
  const [formPassword, setFormPassword] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingUser, setIsSavingUser] = useState<boolean>(false);

  // Modal xác nhận khóa / mở khóa
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Modal xác nhận xóa người dùng
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const loadUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await adminApi.getAllUsers({
        role: roleFilter,
        status: statusFilter,
        search: searchTerm,
      });
      setUsers(data);
    } catch {
      showError('Không thể tải danh sách người dùng từ hệ thống.');
    } finally {
      setIsLoading(false);
    }
  }, [roleFilter, statusFilter, searchTerm, showError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormName('');
    setFormEmail('');
    setFormRole('student');
    setFormPassword('');
    setFormError(null);
    setIsUserModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormPassword('');
    setFormError(null);
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('Vui lòng nhập họ và tên');
      return;
    }

    if (!editingUser) {
      if (!formEmail.trim()) {
        setFormError('Vui lòng nhập địa chỉ email');
        return;
      }
      if (!formPassword || formPassword.length < 6) {
        setFormError('Mật khẩu phải có ít nhất 6 ký tự');
        return;
      }
    } else if (formPassword && formPassword.length < 6) {
      setFormError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    try {
      setIsSavingUser(true);
      if (editingUser) {
        const updated = await adminApi.updateUser(editingUser._id, {
          name: formName.trim(),
          role: formRole,
          ...(formPassword ? { password: formPassword } : {}),
        });
        setUsers((prev) =>
          prev.map((item) => (item._id === updated._id ? updated : item))
        );
        success('Cập nhật tài khoản thành công', `Đã lưu thông tin cho ${updated.name}.`);
      } else {
        await adminApi.createUser({
          name: formName.trim(),
          email: formEmail.trim(),
          password: formPassword,
          role: formRole,
        });
        success('Tạo tài khoản thành công', `Đã tạo tài khoản ${formEmail.trim()}.`);
        loadUsers();
      }
      setIsUserModalOpen(false);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      setFormError(
        errObj?.response?.data?.error || 'Không thể lưu thông tin tài khoản.'
      );
    } finally {
      setIsSavingUser(false);
    }
  };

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
        success(
          'Đã khóa tài khoản',
          `Tài khoản ${targetUser.name} đã bị tạm ngưng truy cập.`
        );
      } else {
        success(
          'Đã mở khóa tài khoản',
          `Tài khoản ${targetUser.name} đã hoạt động trở lại.`
        );
      }

      setUsers((prev) =>
        prev.map((u) =>
          u._id === updated._id ? { ...u, isBlocked: updated.isBlocked } : u
        )
      );
      setTargetUser(null);
    } catch {
      showError('Cập nhật trạng thái thất bại. Vui lòng thử lại!');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      setIsDeleting(true);
      await adminApi.deleteUser(userToDelete._id);
      success(
        'Xóa tài khoản thành công',
        `Đã xóa tài khoản "${userToDelete.name}" khỏi hệ thống.`
      );
      setUserToDelete(null);
      setUsers((prev) => prev.filter((u) => u._id !== userToDelete._id));
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      showError(
        'Không thể xóa tài khoản',
        errObj?.response?.data?.error || 'Có lỗi xảy ra khi xóa tài khoản.'
      );
      setUserToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const renderRoleBadge = (role: Role) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <ShieldCheck className="w-3.5 h-3.5 mr-1 text-purple-600" />
            Quản trị viên
          </span>
        );
      case 'teacher':
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Briefcase className="w-3.5 h-3.5 mr-1 text-blue-600" />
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
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            Khu vực Quản trị Admin
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Quản lý Người dùng
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tạo mới, chỉnh sửa vai trò, đặt lại mật khẩu, khóa hoặc xóa tài khoản người dùng trong hệ thống.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow transition-all"
        >
          <Plus className="w-4 h-4 mr-2" />
          Tạo tài khoản mới
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="mb-6 bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative max-w-md w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Tìm theo họ tên hoặc email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-slate-500" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tất cả vai trò</option>
              <option value="student">Học viên (Student)</option>
              <option value="teacher">Giảng viên (Teacher)</option>
              <option value="admin">Quản trị viên (Admin)</option>
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="blocked">Đã bị khóa</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Tổng cộng: {users.length} tài khoản
          </span>
        </div>

        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center">
            <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
            <p className="mt-3 text-sm text-slate-600">Đang tải danh sách người dùng...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="py-14 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-base font-bold text-slate-700">Không tìm thấy người dùng nào</p>
            <p className="text-xs text-slate-500 mt-1">
              Hãy thử tìm với từ khóa hoặc bộ lọc khác.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Avatar &amp; Họ tên</th>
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
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shrink-0 border border-blue-200 overflow-hidden">
                            {u.avatar ? (
                              <img
                                src={u.avatar}
                                alt={u.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              u.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 leading-snug">
                              {u.name}
                              {isCurrentAdmin && (
                                <span className="ml-2 text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                                  Bạn
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500 font-mono">
                              ID: {u._id.slice(-6)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-slate-600">{u.email}</td>
                      <td className="py-4 px-6">{renderRoleBadge(u.role)}</td>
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
                      <td className="py-4 px-6 text-xs text-slate-600 whitespace-nowrap">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition"
                            title="Sửa thông tin / đổi vai trò / đặt lại mật khẩu"
                          >
                            <Edit className="w-3.5 h-3.5 mr-1 text-slate-500" />
                            Sửa
                          </button>

                          {!isCurrentAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => setTargetUser(u)}
                                className={`inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                  u.isBlocked
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                                }`}
                              >
                                {u.isBlocked ? (
                                  <>
                                    <Unlock className="w-3.5 h-3.5 mr-1" />
                                    Mở khóa
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3.5 h-3.5 mr-1" />
                                    Khóa
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setUserToDelete(u)}
                                className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition"
                                title="Xóa tài khoản"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1" />
                                Xóa
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL TẠO / SỬA NGƯỜI DÙNG ================= */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {editingUser ? 'Chỉnh sửa tài khoản' : 'Tạo tài khoản mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveUser} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email {!editingUser && <span className="text-rose-500">*</span>}
                </label>
                <input
                  type="email"
                  required={!editingUser}
                  disabled={Boolean(editingUser)}
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Vai trò <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formRole}
                  disabled={Boolean(editingUser && currentAdmin?._id === editingUser._id)}
                  onChange={(e) => setFormRole(e.target.value as Role)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
                >
                  <option value="student">Học viên (Student)</option>
                  <option value="teacher">Giảng viên (Teacher)</option>
                  <option value="admin">Quản trị viên (Admin)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingUser
                    ? 'Đặt lại mật khẩu mới (để trống nếu giữ nguyên)'
                    : 'Mật khẩu (ít nhất 6 ký tự)'}{' '}
                  {!editingUser && <span className="text-rose-500">*</span>}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={editingUser ? undefined : 6}
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={editingUser ? 'Nhập mật khẩu mới nếu muốn đổi' : 'Ít nhất 6 ký tự'}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex space-x-3">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition disabled:opacity-50"
                >
                  {isSavingUser ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      Đang lưu...
                    </>
                  ) : editingUser ? (
                    'Lưu thay đổi'
                  ) : (
                    'Tạo tài khoản'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL XÁC NHẬN KHÓA / MỞ KHÓA ================= */}
      {targetUser && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
                targetUser.isBlocked
                  ? 'bg-emerald-100 text-emerald-600'
                  : 'bg-amber-100 text-amber-600'
              }`}
            >
              {targetUser.isBlocked ? (
                <Unlock className="w-6 h-6" />
              ) : (
                <AlertTriangle className="w-6 h-6" />
              )}
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center">
              {targetUser.isBlocked
                ? 'Xác nhận mở khóa tài khoản'
                : 'Xác nhận khóa tài khoản'}
            </h3>
            <p className="mt-2 text-sm text-slate-600 text-center leading-relaxed">
              {targetUser.isBlocked
                ? `Bạn có chắc muốn mở khóa lại cho tài khoản "${targetUser.name}" (${targetUser.email}) không?`
                : `Bạn có chắc muốn khóa tài khoản "${targetUser.name}" (${targetUser.email})? Người dùng này sẽ không thể đăng nhập.`}
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                type="button"
                onClick={() => setTargetUser(null)}
                disabled={isProcessing}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleBlock}
                disabled={isProcessing}
                className={`flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 ${
                  targetUser.isBlocked
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    Đang xử lý...
                  </>
                ) : targetUser.isBlocked ? (
                  'Mở khóa'
                ) : (
                  'Xác nhận khóa'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL XÁC NHẬN XÓA NGƯỜI DÙNG ================= */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center">
              Xác nhận xóa tài khoản
            </h3>
            <p className="mt-2 text-sm text-slate-600 text-center leading-relaxed">
              Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản{' '}
              <strong className="text-slate-900">"{userToDelete.name}"</strong> ({userToDelete.email})?
              {userToDelete.role === 'student' && (
                <span className="block mt-1 text-rose-600 font-medium">
                  Dữ liệu ghi danh, bài nộp và lượt làm Quiz của học viên này cũng sẽ bị xóa.
                </span>
              )}
              {userToDelete.role === 'teacher' && (
                <span className="block mt-1 text-amber-700 font-medium">
                  Lưu ý: Nếu giảng viên đang phụ trách khóa học, hệ thống sẽ chặn xóa cho đến khi bạn chuyển giao khóa học.
                </span>
              )}
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUser}
                disabled={isDeleting}
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    Đang xóa...
                  </>
                ) : (
                  'Xác nhận xóa'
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
