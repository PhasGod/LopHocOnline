import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import { useToast } from '../../components/Toast';
import type { Quiz } from '../../types';
import { getEffectivePassingScore } from '../../utils/gradeScale';
import { QuizEditorModal } from './QuizEditorModal';
import {
  Plus,
  HelpCircle,
  Clock,
  Award,
  Calendar,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Users,
  BarChart3,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

interface ManageQuizzesTabProps {
  courseId: string;
  quizzes: Quiz[];
  onRefresh: () => void;
}

export const ManageQuizzesTab: React.FC<ManageQuizzesTabProps> = ({
  courseId,
  quizzes,
  onRefresh,
}) => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [quizToDelete, setQuizToDelete] = useState<Quiz | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleToggleVisibility = async (quiz: Quiz) => {
    const nextVisibility = quiz.visibility === 'public' ? 'private' : 'public';
    try {
      setTogglingId(quiz._id);
      await teacherApi.updateQuiz(quiz._id, { visibility: nextVisibility });
      success(
        nextVisibility === 'public' ? 'Đã công khai Quiz' : 'Đã chuyển Quiz sang Private',
        nextVisibility === 'public'
          ? 'Học viên hiện có thể nhìn thấy và làm bài Quiz này.'
          : 'Quiz đã được ẩn khỏi học viên và không tính vào tiến độ.'
      );
      onRefresh();
    } catch {
      showError('Không thể cập nhật trạng thái hiển thị Quiz.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleToggleOpen = async (quiz: Quiz) => {
    const nextIsOpen = !quiz.isOpen;
    try {
      setTogglingId(quiz._id);
      await teacherApi.updateQuiz(quiz._id, { isOpen: nextIsOpen });
      success(
        nextIsOpen ? 'Đã mở làm bài Quiz' : 'Đã đóng bài Quiz',
        nextIsOpen
          ? 'Sinh viên có thể làm bài Quiz ngay.'
          : 'Đã ngừng nhận lượt làm bài mới.'
      );
      onRefresh();
    } catch {
      showError('Không thể thay đổi trạng thái đóng/mở Quiz.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!quizToDelete) return;
    try {
      setIsDeleting(true);
      await teacherApi.deleteQuiz(quizToDelete._id);
      success(
        'Xóa bài Quiz thành công',
        `Đã xóa "${quizToDelete.title}" và đồng bộ lại tiến độ học viên.`
      );
      setQuizToDelete(null);
      onRefresh();
    } catch {
      showError('Xóa bài Quiz thất bại. Vui lòng thử lại!');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      {/* Action Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Tổng số <strong className="text-slate-900">{quizzes.length}</strong> bài Quiz trắc nghiệm trong khóa học.
        </p>
        <button
          onClick={() => {
            setEditingQuiz(null);
            setIsEditorOpen(true);
          }}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Tạo bài Quiz mới
        </button>
      </div>

      {/* Quiz List */}
      {quizzes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-violet-50 flex items-center justify-center mx-auto text-violet-600 mb-4">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Khóa học chưa có bài Quiz nào</h3>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Tạo bộ câu hỏi trắc nghiệm (1 đáp án hoặc nhiều đáp án) để hệ thống tự động chấm điểm cho sinh viên.
          </p>
          <button
            onClick={() => {
              setEditingQuiz(null);
              setIsEditorOpen(true);
            }}
            className="mt-5 inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Tạo Quiz đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {quizzes.map((quiz) => {
            const isPublic = quiz.visibility === 'public';
            const isExpired = quiz.dueDate ? new Date(quiz.dueDate) < new Date() : false;
            const passing = getEffectivePassingScore(quiz.maxScore, quiz.passingScore);

            return (
              <div
                key={quiz._id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                <div className="p-6">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          isPublic
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        {isPublic ? (
                          <Eye className="w-3 h-3 mr-1" />
                        ) : (
                          <EyeOff className="w-3 h-3 mr-1" />
                        )}
                        {isPublic ? 'Public' : 'Private'}
                      </span>

                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                          !quiz.isOpen
                            ? 'bg-slate-100 text-slate-600 border-slate-300'
                            : isExpired
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        <Clock className="w-3 h-3 mr-1" />
                        {!quiz.isOpen
                          ? 'Đã đóng'
                          : isExpired
                          ? 'Hết hạn'
                          : 'Đang mở'}
                      </span>
                    </div>

                    <span className="inline-flex items-center text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      <Award className="w-3 h-3 mr-1 text-amber-500" />
                      {quiz.questions?.length || 0} câu · {quiz.maxScore} điểm (Đạt ≥ {passing})
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 line-clamp-1">
                    {quiz.title}
                  </h3>

                  {quiz.description && (
                    <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {quiz.description}
                    </p>
                  )}

                  {/* Meta Info */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    <span className="flex items-center">
                      <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      {quiz.timeLimitMinutes
                        ? `${quiz.timeLimitMinutes} phút`
                        : 'Không giới hạn giờ'}
                    </span>
                    <span>Tối đa {quiz.maxAttempts} lượt</span>
                    <span className="flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      {quiz.dueDate
                        ? `Hạn: ${new Date(quiz.dueDate).toLocaleString('vi-VN')}`
                        : 'Không giới hạn hạn nộp'}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center text-xs text-slate-600 font-medium">
                    <Users className="w-3.5 h-3.5 mr-1 text-indigo-500" />
                    <span>
                      {quiz.uniqueStudentsCount || 0} sinh viên đã làm ({quiz.attemptCount || 0} lượt)
                    </span>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="p-3.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={togglingId === quiz._id}
                      onClick={() => handleToggleVisibility(quiz)}
                      className={`inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        isPublic
                          ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                      }`}
                      title={isPublic ? 'Ẩn sang Private' : 'Công khai cho SV'}
                    >
                      {isPublic ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5 mr-1" />
                          Ẩn
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          Public
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={togglingId === quiz._id}
                      onClick={() => handleToggleOpen(quiz)}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 transition"
                      title={quiz.isOpen ? 'Đóng làm bài' : 'Mở làm bài'}
                    >
                      {quiz.isOpen ? (
                        <>
                          <Lock className="w-3.5 h-3.5 mr-1 text-slate-500" />
                          Đóng
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                          Mở
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQuiz(quiz);
                        setIsEditorOpen(true);
                      }}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 transition"
                    >
                      <Edit className="w-3.5 h-3.5 mr-1 text-slate-500" />
                      Sửa
                    </button>

                    <button
                      type="button"
                      onClick={() => setQuizToDelete(quiz)}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      Xóa
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/teacher/quizzes/${quiz._id}/results`)}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
                    >
                      <BarChart3 className="w-3.5 h-3.5 mr-1" />
                      Kết quả
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      {isEditorOpen && (
        <QuizEditorModal
          courseId={courseId}
          editingQuiz={editingQuiz}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingQuiz(null);
          }}
          onSaved={() => {
            setIsEditorOpen(false);
            setEditingQuiz(null);
            onRefresh();
          }}
        />
      )}

      {/* Delete Confirm Modal */}
      {quizToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center">
              Xác nhận xóa bài Quiz
            </h3>
            <p className="mt-2 text-sm text-slate-500 text-center leading-relaxed">
              Bạn có chắc chắn muốn xóa bài Quiz{' '}
              <strong className="text-slate-800">"{quizToDelete.title}"</strong>?
              {(quizToDelete.attemptCount || 0) > 0 && (
                <span className="block mt-1.5 text-rose-600 font-semibold">
                  Cảnh báo: {quizToDelete.attemptCount} lượt làm bài của sinh viên sẽ bị xóa vĩnh viễn và điểm tổng kết khóa học sẽ được tính lại.
                </span>
              )}
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                type="button"
                onClick={() => setQuizToDelete(null)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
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

export default ManageQuizzesTab;
