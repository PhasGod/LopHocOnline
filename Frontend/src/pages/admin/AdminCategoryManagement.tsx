import React, { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../api/adminApi';
import { useToast } from '../../components/Toast';
import type { Category } from '../../types';
import {
  Layers,
  Plus,
  Trash2,
  Calendar,
  Loader2,
  AlertTriangle,
  Search,
  ShieldCheck,
  Edit,
  X,
  BookOpen,
} from 'lucide-react';

export const AdminCategoryManagement: React.FC = () => {
  const { success, error: showError } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Form thêm mới danh mục
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [isCreating, setIsCreating] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal Sửa danh mục
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  // Modal xác nhận xóa
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const loadCategories = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await adminApi.getCategories();
      setCategories(data);
    } catch {
      showError('Không thể tải danh sách danh mục môn học.');
    } finally {
      setIsLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  // Xử lý tạo danh mục mới
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Vui lòng nhập tên danh mục');
      return;
    }

    try {
      setIsCreating(true);
      const newCat = await adminApi.createCategory({
        name: name.trim(),
        description: description.trim() || undefined,
      });

      success('Tạo danh mục thành công', `Đã thêm danh mục "${newCat.name}".`);
      setName('');
      setDescription('');
      loadCategories();
    } catch (err: unknown) {
      const errorMsg =
        err &&
        typeof err === 'object' &&
        'response' in err &&
        (err as { response?: { data?: { error?: string } } }).response?.data?.error
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : 'Không thể tạo danh mục. Có thể tên đã tồn tại!';
      setFormError(errorMsg || 'Không thể tạo danh mục');
    } finally {
      setIsCreating(false);
    }
  };

  // Mở modal sửa danh mục
  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setEditName(cat.name);
    setEditDescription(cat.description || '');
    setEditError(null);
  };

  // Lưu cập nhật danh mục
  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setEditError(null);

    if (!editName.trim()) {
      setEditError('Tên danh mục không được để trống');
      return;
    }

    try {
      setIsUpdating(true);
      const updated = await adminApi.updateCategory(editingCategory._id, {
        name: editName.trim(),
        description: editDescription.trim(),
      });
      success('Cập nhật danh mục thành công', `Đã lưu "${updated.name}".`);
      setEditingCategory(null);
      loadCategories();
    } catch (err: unknown) {
      const errorMsg =
        err &&
        typeof err === 'object' &&
        'response' in err &&
        (err as { response?: { data?: { error?: string } } }).response?.data?.error
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : 'Không thể cập nhật danh mục.';
      setEditError(errorMsg || 'Không thể cập nhật danh mục');
    } finally {
      setIsUpdating(false);
    }
  };

  // Xử lý xóa danh mục
  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;

    try {
      setIsDeleting(true);
      await adminApi.deleteCategory(categoryToDelete._id);
      success('Xóa danh mục thành công', `Đã xóa danh mục "${categoryToDelete.name}".`);
      setCategoryToDelete(null);
      loadCategories();
    } catch (err: unknown) {
      const errorMsg =
        err &&
        typeof err === 'object' &&
        'response' in err &&
        (err as { response?: { data?: { error?: string } } }).response?.data?.error
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : 'Không thể xóa danh mục này (có thể đang có khóa học thuộc danh mục).';
      showError('Xóa thất bại', errorMsg || 'Không thể xóa danh mục');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredCategories = categories.filter(
    (cat) =>
      cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (cat.description &&
        cat.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200 mb-2">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
          Khu vực Quản trị Admin
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Quản lý Danh mục Môn học
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Tạo mới, chỉnh sửa và theo dõi số lượng khóa học trong từng danh mục.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form thêm mới danh mục */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-6 sticky top-24">
            <h2 className="text-base font-bold text-slate-900 flex items-center mb-4">
              <Plus className="w-4 h-4 mr-2 text-blue-600" />
              Thêm danh mục mới
            </h2>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2 shrink-0" />
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên danh mục <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="VD: Lập trình Web, Trí tuệ Nhân tạo..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mô tả danh mục
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả các chủ đề và phạm vi kiến thức..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                />
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow transition-all disabled:opacity-50"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-1.5" />
                    Tạo danh mục
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Categories List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm flex items-center justify-between gap-4">
            <div className="relative max-w-sm w-full">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                placeholder="Tìm kiếm danh mục..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <span className="text-xs text-slate-600 font-semibold">
              {filteredCategories.length} danh mục
            </span>
          </div>

          <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="py-16 flex flex-col items-center justify-center">
                <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                <p className="mt-3 text-sm text-slate-600">Đang tải danh mục...</p>
              </div>
            ) : filteredCategories.length === 0 ? (
              <div className="py-14 text-center">
                <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-base font-bold text-slate-700">Chưa có danh mục nào</p>
                <p className="text-xs text-slate-500 mt-1">
                  Sử dụng biểu mẫu bên trái để thêm danh mục đầu tiên.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      <th className="py-3.5 px-6">Tên danh mục</th>
                      <th className="py-3.5 px-4">Số khóa học</th>
                      <th className="py-3.5 px-4">Mô tả</th>
                      <th className="py-3.5 px-4">Ngày tạo</th>
                      <th className="py-3.5 px-6 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredCategories.map((cat) => (
                      <tr key={cat._id} className="hover:bg-slate-50/70 transition">
                        <td className="py-4 px-6">
                          <div className="flex items-center space-x-2.5">
                            <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                              <Layers className="w-4 h-4" />
                            </span>
                            <span className="font-semibold text-slate-900">{cat.name}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                            <BookOpen className="w-3 h-3 mr-1 text-slate-500" />
                            {cat.courseCount ?? 0} khóa
                          </span>
                        </td>

                        <td className="py-4 px-4 text-xs text-slate-600 max-w-xs">
                          {cat.description ? (
                            <p className="line-clamp-2 leading-relaxed">{cat.description}</p>
                          ) : (
                            <span className="text-slate-400 italic">Không có mô tả</span>
                          )}
                        </td>

                        <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap">
                          <span className="flex items-center">
                            <Calendar className="w-3.5 h-3.5 mr-1 text-slate-500" />
                            {cat.createdAt
                              ? new Date(cat.createdAt).toLocaleDateString('vi-VN')
                              : '—'}
                          </span>
                        </td>

                        <td className="py-4 px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(cat)}
                              className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition"
                              title="Sửa danh mục"
                            >
                              <Edit className="w-3.5 h-3.5 mr-1 text-slate-500" />
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => setCategoryToDelete(cat)}
                              className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition"
                              title="Xóa danh mục"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1" />
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ================= MODAL SỬA DANH MỤC ================= */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">Chỉnh sửa danh mục</h3>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertTriangle className="w-4 h-4 mr-2 shrink-0" />
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateCategory} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên danh mục <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mô tả danh mục
                </label>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-2 flex space-x-3">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="flex-1 px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition disabled:opacity-50"
                >
                  {isUpdating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    'Lưu thay đổi'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL XÁC NHẬN XÓA DANH MỤC ================= */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center">
              Xác nhận xóa danh mục
            </h3>
            <p className="mt-2 text-sm text-slate-600 text-center leading-relaxed">
              Bạn có chắc chắn muốn xóa danh mục{' '}
              <strong className="text-slate-900">"{categoryToDelete.name}"</strong> không? Lưu ý: Không thể xóa danh mục nếu đang có các khóa học thuộc danh mục này.
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    Đang xóa...
                  </>
                ) : (
                  'Xóa danh mục'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategoryManagement;
