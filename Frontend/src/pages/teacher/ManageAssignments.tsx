import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import { useToast } from '../../components/Toast';
import type { Course, Assignment } from '../../types';
import {
  ArrowLeft,
  Plus,
  FileText,
  Calendar,
  Award,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
  ExternalLink,
} from 'lucide-react';

export const ManageAssignments: React.FC = () => {
  const { id: courseId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modal tạo bài tập mới
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [title, setTitle] = useState<string>('');
  const [instructions, setInstructions] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>('');
  const [maxScore, setMaxScore] = useState<number>(100);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!courseId) return;
    try {
      setIsLoading(true);
      const [courseData, assignmentList] = await Promise.all([
        teacherApi.getCourseById(courseId),
        teacherApi.getAssignmentsByCourse(courseId),
      ]);
      setCourse(courseData);
      setAssignments(assignmentList);
    } catch {
      showError('Không thể tải thông tin bài tập hoặc khóa học.');
    } finally {
      setIsLoading(false);
    }
  }, [courseId, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!courseId) return;

    if (!title.trim()) {
      setFormError('Vui lòng nhập tiêu đề bài tập');
      return;
    }

    if (!dueDate) {
      setFormError('Vui lòng chọn hạn nộp bài');
      return;
    }

    try {
      setIsSubmitting(true);
      await teacherApi.createAssignment(courseId, {
        title: title.trim(),
        instructions: instructions.trim() || undefined,
        dueDate: new Date(dueDate).toISOString(),
        maxScore: Number(maxScore) || 100,
      });

      success('Tạo bài tập thành công', `Đã giao bài tập "${title.trim()}".`);
      // Reset form
      setTitle('');
      setInstructions('');
      setDueDate('');
      setMaxScore(100);
      setIsModalOpen(false);

      // Refresh list
      loadData();
    } catch {
      setFormError('Không thể tạo bài tập. Vui lòng kiểm tra lại!');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Đang tải danh sách bài tập...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top back navigation */}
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
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
            Khóa học: {course?.title || 'Khóa học'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Quản lý Bài tập đã giao
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tạo mới bài tập cho sinh viên và theo dõi danh sách các bài nộp để chấm điểm.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
        >
          <Plus className="w-4 h-4 mr-2" />
          Giao bài tập mới
        </button>
      </div>

      {/* Assignment List */}
      {assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mx-auto text-indigo-500 mb-4">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Khóa học này chưa có bài tập nào</h3>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Bấm vào nút "Giao bài tập mới" ở góc trên để tạo câu hỏi và yêu cầu nộp bài cho sinh viên.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="mt-5 inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Tạo bài tập đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {assignments.map((assignment) => {
            const isExpired = new Date(assignment.dueDate) < new Date();

            return (
              <div
                key={assignment._id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        isExpired
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      <Clock className="w-3 h-3 mr-1" />
                      {isExpired ? 'Hết hạn nộp' : 'Đang mở nộp bài'}
                    </span>

                    <span className="inline-flex items-center text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      <Award className="w-3 h-3 mr-1 text-amber-500" />
                      Điểm tối đa: {assignment.maxScore}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 line-clamp-1">
                    {assignment.title}
                  </h3>

                  {assignment.instructions && (
                    <p className="mt-2 text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {assignment.instructions}
                    </p>
                  )}

                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
                    <span className="flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      Hạn nộp: {new Date(assignment.dueDate).toLocaleString('vi-VN')}
                    </span>
                  </div>
                </div>

                {/* Footer action */}
                <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Theo dõi & đánh giá kết quả
                  </span>
                  <button
                    onClick={() => navigate(`/teacher/assignments/${assignment._id}/grade`)}
                    className="inline-flex items-center px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
                  >
                    <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                    Chấm điểm bài nộp
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MODAL TẠO BÀI TẬP MỚI ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <Plus className="w-4 h-4 mr-2 text-indigo-600" />
                Giao bài tập mới cho khóa học
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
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

            <form onSubmit={handleCreateAssignment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tiêu đề bài tập <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Bài tập tuần 1 - Xây dựng Component Todo List"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hạn nộp bài <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Điểm số tối đa <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    required
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hướng dẫn làm bài & Yêu cầu
                </label>
                <textarea
                  rows={4}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Mô tả chi tiết yêu cầu bài tập, định dạng nộp file hoặc link Github..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
              </div>

              <div className="pt-3 flex space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    'Giao bài tập'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAssignments;
