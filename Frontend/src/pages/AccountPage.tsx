import React, { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { authApi } from '../api/authApi';
import { useToast } from '../components/Toast';
import {
  User as UserIcon,
  Mail,
  ShieldCheck,
  KeyRound,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export const AccountPage: React.FC = () => {
  const { user, updateUserSession } = useAuth();
  const { success, error: showError } = useToast();

  // Profile Form
  const [name, setName] = useState<string>(user?.name || '');
  const [avatar, setAvatar] = useState<string>(user?.avatar || '');
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password Form
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [isSavingPassword, setIsSavingPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    if (!name.trim()) {
      setProfileError('Vui lòng nhập họ và tên');
      return;
    }

    try {
      setIsSavingProfile(true);
      const updated = await authApi.updateProfile({
        name: name.trim(),
        avatar: avatar.trim(),
      });
      updateUserSession(updated);
      success('Cập nhật hồ sơ thành công', 'Thông tin cá nhân của bạn đã được lưu.');
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      const msg =
        errObj?.response?.data?.error || 'Không thể cập nhật hồ sơ. Vui lòng thử lại!';
      setProfileError(msg);
      showError('Cập nhật thất bại', msg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!currentPassword || !newPassword) {
      setPasswordError('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Mật khẩu xác nhận không khớp với mật khẩu mới');
      return;
    }

    try {
      setIsSavingPassword(true);
      await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      success('Đổi mật khẩu thành công', 'Mật khẩu mới đã được áp dụng.');
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      const msg =
        errObj?.response?.data?.error || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại!';
      setPasswordError(msg);
      showError('Đổi mật khẩu thất bại', msg);
    } finally {
      setIsSavingPassword(false);
    }
  };

  const roleLabel =
    user?.role === 'admin'
      ? 'Quản trị viên'
      : user?.role === 'teacher'
      ? 'Giảng viên'
      : 'Học viên';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center space-x-2 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
          <UserIcon className="w-4 h-4" />
          <span>Tài khoản &amp; Bảo mật</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Hồ sơ cá nhân (Account)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Quản lý tên hiển thị, ảnh đại diện và mật khẩu đăng nhập tài khoản của bạn.
        </p>
      </div>

      {/* Summary Banner */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-6 shadow-sm mb-8 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-3xl shrink-0 overflow-hidden border border-blue-200">
          {avatar || user?.avatar ? (
            <img
              src={avatar || user?.avatar}
              alt={user?.name}
              className="w-full h-full object-cover"
            />
          ) : (
            user?.name?.charAt(0).toUpperCase() || 'U'
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-900 truncate">
              {user?.name}
            </h2>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              {roleLabel}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="flex items-center">
              <Mail className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
              {user?.email}
            </span>
            {user?.createdAt && (
              <span className="flex items-center">
                <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                Tham gia: {new Date(user.createdAt).toLocaleDateString('vi-VN')}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Form Cập nhật Hồ sơ */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center">
            <CheckCircle2 className="w-4 h-4 mr-2 text-blue-600" />
            Thông tin cá nhân
          </h3>

          {profileError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
              <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
              {profileError}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email đăng nhập (không thể thay đổi)
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ và tên..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                URL Ảnh đại diện (Avatar)
              </label>
              <input
                type="url"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingProfile}
              className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow transition-all disabled:opacity-50"
            >
              {isSavingProfile ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Lưu thông tin
                </>
              )}
            </button>
          </form>
        </div>

        {/* Form Đổi mật khẩu */}
        <div className="bg-white rounded-xl border border-slate-200/90 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center">
            <KeyRound className="w-4 h-4 mr-2 text-blue-600" />
            Đổi mật khẩu
          </h3>

          {passwordError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
              <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
              {passwordError}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu hiện tại <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu đang dùng"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu mới (ít nhất 6 ký tự) <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingPassword}
              className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 shadow-sm transition-all disabled:opacity-50"
            >
              {isSavingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Đang cập nhật...
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 mr-2" />
                  Cập nhật mật khẩu
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
