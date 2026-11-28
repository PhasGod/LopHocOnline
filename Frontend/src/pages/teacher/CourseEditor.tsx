import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import { uploadApi } from '../../api/uploadApi';
import { useToast } from '../../components/Toast';
import type { Category, Material, MaterialType } from '../../types';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  FileText,
  Video,
  BookOpen,
  Loader2,
  AlertCircle,
  X,
  ExternalLink,
  Upload,
  Paperclip,
  CheckCircle2,
} from 'lucide-react';

export const CourseEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  // Course Form States
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [materials, setMaterials] = useState<Material[]>([]);

  // Metadata States
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Modal Thêm tài liệu mới
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState<boolean>(false);
  const [materialTitle, setMaterialTitle] = useState<string>('');
  const [materialType, setMaterialType] = useState<MaterialType>('video_link');
  const [materialContentUrl, setMaterialContentUrl] = useState<string>('');
  const [materialBody, setMaterialBody] = useState<string>('');
  const [materialModalError, setMaterialModalError] = useState<string | null>(null);
  const [isUploadingPdf, setIsUploadingPdf] = useState<boolean>(false);
  const [uploadedPdfName, setUploadedPdfName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load Categories & Course data if Edit Mode
  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const catList = await teacherApi.getCategories();
        if (isMounted) {
          setCategories(catList);
          setCategoryId((prev) => (prev ? prev : catList.length > 0 ? catList[0]._id : ''));
        }

        if (isEditMode && id) {
          const course = await teacherApi.getCourseById(id);
          if (isMounted && course) {
            setTitle(course.title);
            setDescription(course.description);
            const catId = typeof course.category === 'object' && course.category ? course.category._id : (course.category as string);
            setCategoryId(catId);
            setMaterials(course.materials || []);
          }
        }
      } catch {
        if (isMounted) {
          showError('Không thể tải thông tin khóa học hoặc danh mục.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [id, isEditMode, showError]);

  // Xử lý upload file PDF thật
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setMaterialModalError('Chỉ chấp nhận tệp định dạng PDF (.pdf)!');
      return;
    }

    try {
      setIsUploadingPdf(true);
      setMaterialModalError(null);
      const url = await uploadApi.uploadPdf(file);
      setMaterialContentUrl(url);
      setUploadedPdfName(file.name);
      success('Tải lên PDF thành công', `Đã lưu tệp "${file.name}".`);
      if (!materialTitle.trim()) {
        setMaterialTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      const errorMsg =
        errObj?.response?.data?.error || 'Không thể tải lên file PDF. Vui lòng thử lại!';
      setMaterialModalError(errorMsg);
    } finally {
      setIsUploadingPdf(false);
    }
  };

  // Xóa / Gỡ file PDF đã upload để chọn lại từ đầu
  const handleRemoveUploadedPdf = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (uploadedPdfName) {
      const autoTitle = uploadedPdfName.replace(/\.[^/.]+$/, '');
      if (materialTitle.trim() === autoTitle) {
        setMaterialTitle('');
      }
    }
    setUploadedPdfName(null);
    setMaterialContentUrl('');
    setMaterialModalError(null);
  };

  // Đóng modal và reset form thêm tài liệu
  const handleCloseModal = () => {
    setMaterialTitle('');
    setMaterialType('video_link');
    setMaterialContentUrl('');
    setMaterialBody('');
    setUploadedPdfName(null);
    setIsUploadingPdf(false);
    setMaterialModalError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsMaterialModalOpen(false);
  };

  // Xử lý thêm tài liệu vào danh sách
  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    setMaterialModalError(null);

    if (!materialTitle.trim()) {
      setMaterialModalError('Vui lòng nhập tiêu đề tài liệu');
      return;
    }

    if ((materialType === 'pdf' || materialType === 'video_link') && !materialContentUrl.trim()) {
      setMaterialModalError('Vui lòng tải lên tệp PDF hoặc nhập đường dẫn URL tài liệu');
      return;
    }

    if (materialType === 'reading' && !materialBody.trim()) {
      setMaterialModalError('Vui lòng nhập nội dung bài đọc');
      return;
    }

    const newMaterial: Material = {
      title: materialTitle.trim(),
      type: materialType,
      contentUrl: materialContentUrl.trim() || undefined,
      body: materialBody.trim() || undefined,
    };

    setMaterials((prev) => [...prev, newMaterial]);
    success('Thêm tài liệu thành công', `Đã thêm "${materialTitle.trim()}" vào khóa học.`);

    // Reset Form Modal
    setMaterialTitle('');
    setMaterialType('video_link');
    setMaterialContentUrl('');
    setMaterialBody('');
    setUploadedPdfName(null);
    setIsUploadingPdf(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setIsMaterialModalOpen(false);
  };

  // Xử lý xóa tài liệu
  const handleRemoveMaterial = (indexToRemove: number) => {
    setMaterials((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    success('Đã xóa tài liệu', 'Tài liệu đã được xóa khỏi danh sách.');
  };

  // Xử lý lưu khóa học
  const handleSubmitCourse = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      showError('Vui lòng nhập tiêu đề khóa học');
      return;
    }

    if (!description.trim()) {
      showError('Vui lòng nhập mô tả khóa học');
      return;
    }

    if (!categoryId) {
      showError('Vui lòng chọn danh mục môn học');
      return;
    }

    try {
      setIsSubmitting(true);

      if (isEditMode && id) {
        await teacherApi.updateCourse(id, {
          title: title.trim(),
          description: description.trim(),
          category: categoryId,
          materials,
        });
        success('Cập nhật thành công', `Khóa học "${title.trim()}" đã được lưu.`);
      } else {
        await teacherApi.createCourse({
          title: title.trim(),
          description: description.trim(),
          category: categoryId,
          materials,
        });
        success('Tạo khóa học thành công', `Khóa học "${title.trim()}" đã sẵn sàng.`);
      }

      navigate('/teacher/dashboard');
    } catch {
      showError(
        isEditMode ? 'Cập nhật thất bại' : 'Tạo khóa học thất bại',
        'Vui lòng kiểm tra lại thông tin và thử lại.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Đang tải thông tin khóa học...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/teacher/dashboard"
          className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Quay lại Bảng điều khiển
        </Link>
      </div>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {isEditMode ? 'Chỉnh sửa Khóa học' : 'Tạo Khóa học mới'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isEditMode
            ? 'Cập nhật nội dung tiêu đề, mô tả và cấu trúc bài giảng của lớp học.'
            : 'Điền thông tin và tải lên tài liệu bài học để học viên có thể học tập.'}
        </p>
      </div>

      <form onSubmit={handleSubmitCourse} className="space-y-8">
        {/* Course Info Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center">
            <BookOpen className="w-5 h-5 mr-2 text-indigo-600" />
            Thông tin cơ bản
          </h2>

          <div className="grid grid-cols-1 gap-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Tiêu đề khóa học <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Lập trình React TypeScript từ cơ bản đến nâng cao"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Danh mục môn học <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
              >
                <option value="" disabled>-- Chọn danh mục môn học --</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Mô tả khóa học <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mô tả mục tiêu khóa học, kiến thức thu được và đối tượng sinh viên..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* Materials Management Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-indigo-600" />
                Tài liệu & Bài giảng ({materials.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Thêm video, tài liệu PDF hoặc bài đọc hướng dẫn trực tiếp cho sinh viên.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setMaterialModalError(null);
                setIsMaterialModalOpen(true);
              }}
              className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 shadow-sm transition"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Thêm tài liệu mới
            </button>
          </div>

          {materials.length === 0 ? (
            <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600">Chưa có bài giảng hay tài liệu nào</p>
              <p className="text-xs text-slate-400 mt-1">
                Nhấn vào nút "Thêm tài liệu mới" để bổ sung bài học cho khóa học này.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {materials.map((mat, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-50 transition flex items-center justify-between gap-4"
                >
                  <div className="flex items-center space-x-3 overflow-hidden">
                    <span className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0">
                      {idx + 1}
                    </span>

                    <div className="shrink-0">
                      {mat.type === 'video_link' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-red-100 text-red-800">
                          <Video className="w-3 h-3 mr-1" />
                          Video
                        </span>
                      )}
                      {mat.type === 'pdf' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800">
                          <FileText className="w-3 h-3 mr-1" />
                          PDF
                        </span>
                      )}
                      {mat.type === 'reading' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800">
                          <BookOpen className="w-3 h-3 mr-1" />
                          Reading
                        </span>
                      )}
                    </div>

                    <div className="truncate">
                      <p className="text-sm font-semibold text-slate-800 truncate">{mat.title}</p>
                      {mat.contentUrl && (
                        <a
                          href={mat.contentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-indigo-600 hover:underline flex items-center mt-0.5 truncate"
                        >
                          {mat.contentUrl}
                          <ExternalLink className="w-3 h-3 ml-1 shrink-0" />
                        </a>
                      )}
                      {mat.body && (
                        <p className="text-xs text-slate-500 truncate mt-0.5">{mat.body}</p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveMaterial(idx)}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition shrink-0 shadow-xs"
                    title="Xóa tài liệu này khỏi khóa học"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-500" />
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-4 pt-4 border-t border-slate-200">
          <Link
            to="/teacher/dashboard"
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            Hủy bỏ
          </Link>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                {isEditMode ? 'Lưu cập nhật' : 'Tạo khóa học'}
              </>
            )}
          </button>
        </div>
      </form>

      {/* ================= MODAL THÊM TÀI LIỆU ================= */}
      {isMaterialModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <Plus className="w-4 h-4 mr-2 text-indigo-600" />
                Thêm tài liệu bài giảng
              </h3>
              <button
                type="button"
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {materialModalError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
                {materialModalError}
              </div>
            )}

            <form onSubmit={handleAddMaterial} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tiêu đề tài liệu <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={materialTitle}
                  onChange={(e) => setMaterialTitle(e.target.value)}
                  placeholder="VD: Bài 1 - Giới thiệu cấu trúc Component"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Loại tài liệu
                </label>
                <select
                  value={materialType}
                  onChange={(e) => {
                    const newType = e.target.value as MaterialType;
                    setMaterialType(newType);
                    setMaterialModalError(null);
                  }}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                >
                  <option value="video_link">Video bài giảng (URL)</option>
                  <option value="pdf">Tài liệu PDF (Tải lên file hoặc URL)</option>
                  <option value="reading">Bài đọc / Lý thuyết (Văn bản)</option>
                </select>
              </div>

              {/* Loại tài liệu: PDF (Upload file thật hoặc nhập link) */}
              {materialType === 'pdf' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tải lên tệp PDF từ máy tính
                    </label>

                    {uploadedPdfName ? (
                      /* Khi đã tải lên thành công: hiển thị thông báo + nút Xóa file / Chọn lại */
                      <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-fadeIn">
                        <div className="flex items-center space-x-3 overflow-hidden">
                          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                          <div className="truncate">
                            <p className="text-xs font-bold text-slate-800 truncate">{uploadedPdfName}</p>
                            <p className="text-[11px] text-emerald-700 mt-0.5">Tải lên máy chủ thành công</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 shrink-0">
                          <button
                            type="button"
                            onClick={handleRemoveUploadedPdf}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 shadow-sm transition"
                            title="Xóa tệp đã tải lên để chọn lại"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-500" />
                            Xóa file / Chọn lại
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Khi chưa tải file: hiển thị ô kéo thả / click để chọn file */
                      <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-xl p-4 text-center transition bg-slate-50/50">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf"
                          id="pdfFileInput"
                          disabled={isUploadingPdf}
                          onChange={handlePdfUpload}
                          className="hidden"
                        />
                        <label
                          htmlFor="pdfFileInput"
                          className="cursor-pointer flex flex-col items-center justify-center space-y-2"
                        >
                          {isUploadingPdf ? (
                            <div className="flex items-center space-x-2 text-indigo-600 py-2">
                              <Loader2 className="w-6 h-6 animate-spin" />
                              <span className="text-xs font-semibold">Đang tải file PDF lên máy chủ...</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center text-slate-600 py-1">
                              <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1">
                                <Upload className="w-4 h-4" />
                              </div>
                              <span className="text-xs font-semibold text-indigo-600 hover:underline">
                                Bấm để chọn file PDF (.pdf)
                              </span>
                              <span className="text-[11px] text-slate-400 mt-0.5">
                                Kích thước tối đa 20MB
                              </span>
                            </div>
                          )}
                        </label>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Đường dẫn file PDF (Tự động điền sau khi upload hoặc nhập link ngoài) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative rounded-xl shadow-sm">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Paperclip className="w-4 h-4" />
                      </div>
                      <input
                        type="url"
                        required
                        value={materialContentUrl}
                        onChange={(e) => setMaterialContentUrl(e.target.value)}
                        placeholder="https://... hoặc link sau khi tải lên"
                        className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Loại tài liệu: Video link */}
              {materialType === 'video_link' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Đường dẫn liên kết Video (YouTube, Google Drive...) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="url"
                    required
                    value={materialContentUrl}
                    onChange={(e) => setMaterialContentUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  />
                </div>
              )}

              {/* Loại tài liệu: Reading */}
              {materialType === 'reading' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nội dung bài đọc <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={materialBody}
                    onChange={(e) => setMaterialBody(e.target.value)}
                    placeholder="Nhập nội dung bài đọc lý thuyết, ghi chú bài học..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  />
                </div>
              )}

              <div className="pt-3 flex space-x-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="flex-1 px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
                >
                  Thêm vào danh sách
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseEditor;
