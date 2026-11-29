import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import { uploadApi } from '../../api/uploadApi';
import { useToast } from '../../components/Toast';
import type { Course, Assignment, Quiz, VisibilityStatus } from '../../types';
import { getEffectivePassingScore } from '../../utils/gradeScale';
import { ManageQuizzesTab } from '../../components/teacher/ManageQuizzesTab';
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
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Paperclip,
  Upload,
  AlertTriangle,
  HelpCircle,
  Users,
} from 'lucide-react';

const toLocalDatetimeInput = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export const ManageAssignments: React.FC = () => {
  const { id: courseId } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const initialTab = searchParams.get('tab') === 'quizzes' ? 'quizzes' : 'assignments';
  const [activeTab, setActiveTab] = useState<'assignments' | 'quizzes'>(initialTab);

  const [course, setCourse] = useState<Course | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Modal tạo / sửa bài tập
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [title, setTitle] = useState<string>('');
  const [instructions, setInstructions] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>('');
  const [maxScore, setMaxScore] = useState<number>(10);
  const [passingScoreInput, setPassingScoreInput] = useState<string>('');
  const [isOpen, setIsOpen] = useState<boolean>(true);
  const [allowLateSubmission, setAllowLateSubmission] = useState<boolean>(true);
  const [visibility, setVisibility] = useState<VisibilityStatus>('private');
  const [isUploadingPdf, setIsUploadingPdf] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Modal xóa bài tập
  const [assignmentToDelete, setAssignmentToDelete] = useState<Assignment | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    if (!courseId) return;
    try {
      setIsLoading(true);
      const [courseData, assignmentList, quizList] = await Promise.all([
        teacherApi.getCourseById(courseId),
        teacherApi.getAssignmentsByCourse(courseId),
        teacherApi.getQuizzesByCourse(courseId),
      ]);
      setCourse(courseData);
      setAssignments(assignmentList);
      setQuizzes(quizList);
    } catch {
      showError('Không thể tải thông tin bài tập, Quiz hoặc khóa học.');
    } finally {
      setIsLoading(false);
    }
  }, [courseId, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSwitchTab = (tab: 'assignments' | 'quizzes') => {
    setActiveTab(tab);
    setSearchParams(tab === 'quizzes' ? { tab: 'quizzes' } : {});
  };

  const resetForm = () => {
    setEditingAssignment(null);
    setTitle('');
    setInstructions('');
    setAttachmentUrl('');
    setAttachmentName('');
    setDueDate('');
    setMaxScore(10);
    setPassingScoreInput('');
    setIsOpen(true);
    setAllowLateSubmission(true);
    setVisibility('private');
    setFormError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (asm: Assignment) => {
    setEditingAssignment(asm);
    setTitle(asm.title);
    setInstructions(asm.instructions || '');
    setAttachmentUrl(asm.attachmentUrl || '');
    setAttachmentName(asm.attachmentName || '');
    setDueDate(toLocalDatetimeInput(asm.dueDate));
    setMaxScore(asm.maxScore || 10);
    setPassingScoreInput(
      asm.passingScore !== undefined && asm.passingScore !== null
        ? String(asm.passingScore)
        : ''
    );
    setIsOpen(asm.isOpen !== false);
    setAllowLateSubmission(asm.allowLateSubmission !== false);
    setVisibility(asm.visibility === 'private' ? 'private' : 'public');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setFormError('Chỉ chấp nhận tệp định dạng PDF (.pdf)!');
      return;
    }

    try {
      setIsUploadingPdf(true);
      setFormError(null);
      const url = await uploadApi.uploadPdf(file);
      setAttachmentUrl(url);
      setAttachmentName(file.name);
      success('Tải lên đề bài PDF thành công', `Đã đính kèm "${file.name}".`);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      setFormError(
        errObj?.response?.data?.error || 'Không thể tải lên file PDF. Vui lòng thử lại!'
      );
    } finally {
      setIsUploadingPdf(false);
    }
  };

  const handleSaveAssignment = async (e: React.FormEvent) => {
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

    const hasSubmissions = Boolean(
      editingAssignment && (editingAssignment.submissionCount || 0) > 0
    );
    const parsedMax = hasSubmissions
      ? editingAssignment!.maxScore
      : Number(maxScore) || 10;

    const parsedPassing =
      passingScoreInput.trim() !== ''
        ? Number(passingScoreInput)
        : getEffectivePassingScore(parsedMax);

    if (
      Number.isNaN(parsedPassing) ||
      parsedPassing < 0 ||
      parsedPassing > parsedMax
    ) {
      setFormError(`Điểm đạt tối thiểu phải nằm trong khoảng 0 - ${parsedMax}`);
      return;
    }

    try {
      setIsSubmitting(true);
      if (editingAssignment) {
        await teacherApi.updateAssignment(editingAssignment._id, {
          title: title.trim(),
          instructions: instructions.trim(),
          attachmentUrl: attachmentUrl.trim(),
          attachmentName: attachmentName.trim(),
          dueDate: new Date(dueDate).toISOString(),
          ...(hasSubmissions ? {} : { maxScore: parsedMax }),
          passingScore: parsedPassing,
          isOpen,
          allowLateSubmission,
          visibility,
        });
        success('Cập nhật bài tập thành công', `Đã lưu thay đổi cho "${title.trim()}".`);
      } else {
        await teacherApi.createAssignment(courseId, {
          title: title.trim(),
          instructions: instructions.trim() || undefined,
          attachmentUrl: attachmentUrl.trim() || undefined,
          attachmentName: attachmentName.trim() || undefined,
          dueDate: new Date(dueDate).toISOString(),
          maxScore: parsedMax,
          passingScore: parsedPassing,
          isOpen,
          allowLateSubmission,
          visibility,
        });
        success(
          'Tạo bài tập thành công',
          `Đã tạo "${title.trim()}" (${
            visibility === 'private' ? 'Đang ở chế độ Private' : 'Đã Public cho SV'
          }).`
        );
      }

      setIsModalOpen(false);
      resetForm();
      loadData();
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      setFormError(
        errObj?.response?.data?.error || 'Không thể lưu bài tập. Vui lòng kiểm tra lại!'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleVisibility = async (asm: Assignment) => {
    const current = asm.visibility === 'private' ? 'private' : 'public';
    const nextVisibility: VisibilityStatus =
      current === 'public' ? 'private' : 'public';
    try {
      setTogglingId(asm._id);
      await teacherApi.updateAssignment(asm._id, { visibility: nextVisibility });
      success(
        nextVisibility === 'public'
          ? 'Đã công khai bài tập'
          : 'Đã chuyển bài tập sang Private',
        nextVisibility === 'public'
          ? 'Học viên hiện có thể nhìn thấy và nộp bài.'
          : 'Bài tập đã được ẩn khỏi học viên và không tính vào tiến độ.'
      );
      loadData();
    } catch {
      showError('Không thể cập nhật trạng thái hiển thị.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleToggleOpen = async (asm: Assignment) => {
    const nextIsOpen = asm.isOpen === false;
    try {
      setTogglingId(asm._id);
      await teacherApi.updateAssignment(asm._id, { isOpen: nextIsOpen });
      success(
        nextIsOpen ? 'Đã mở nhận bài nộp' : 'Đã đóng bài tập',
        nextIsOpen ? 'Sinh viên có thể nộp bài.' : 'Đã ngừng nhận bài nộp mới.'
      );
      loadData();
    } catch {
      showError('Không thể cập nhật trạng thái đóng/mở.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!assignmentToDelete) return;
    try {
      setIsDeleting(true);
      await teacherApi.deleteAssignment(assignmentToDelete._id);
      success(
        'Xóa bài tập thành công',
        `Đã xóa "${assignmentToDelete.title}" và đồng bộ lại tiến độ học viên.`
      );
      setAssignmentToDelete(null);
      loadData();
    } catch {
      showError('Xóa bài tập thất bại. Vui lòng thử lại!');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Đang tải danh sách bài tập &amp; Quiz...</p>
      </div>
    );
  }

  const editingHasSubmissions = Boolean(
    editingAssignment && (editingAssignment.submissionCount || 0) > 0
  );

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
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
            Khóa học: {course?.title || 'Khóa học'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
            Quản lý Bài tập &amp; Quiz
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Chuẩn bị bài tập hoặc Quiz ở chế độ Private, bật Public khi sẵn sàng, đóng/mở nộp bài và theo dõi kết quả.
          </p>
        </div>

        {activeTab === 'assignments' && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
          >
            <Plus className="w-4 h-4 mr-2" />
            Giao bài tập mới
          </button>
        )}
      </div>

      {/* 2 Tabs: Bài tập (Assignment) & Trắc nghiệm (Quiz) */}
      <div className="mb-6 border-b border-slate-200 flex space-x-2">
        <button
          type="button"
          onClick={() => handleSwitchTab('assignments')}
          className={`inline-flex items-center px-4 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'assignments'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-4 h-4 mr-2" />
          Bài tập (Assignment)
          <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-700">
            {assignments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTab('quizzes')}
          className={`inline-flex items-center px-4 py-2.5 text-sm font-bold border-b-2 transition ${
            activeTab === 'quizzes'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <HelpCircle className="w-4 h-4 mr-2" />
          Trắc nghiệm (Quiz)
          <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-700">
            {quizzes.length}
          </span>
        </button>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'quizzes' && courseId ? (
        <ManageQuizzesTab
          courseId={courseId}
          quizzes={quizzes}
          onRefresh={loadData}
        />
      ) : assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mx-auto text-indigo-500 mb-4">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Khóa học này chưa có bài tập nào</h3>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Bấm vào nút "Giao bài tập mới" để tạo đề bài (có thể để Private chuẩn bị trước rồi Public sau).
          </p>
          <button
            onClick={openCreateModal}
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
            const isAsmOpen = assignment.isOpen !== false;
            const isPublic = assignment.visibility !== 'private';
            const allowLate = assignment.allowLateSubmission !== false;

            return (
              <div
                key={assignment._id}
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
                          !isAsmOpen
                            ? 'bg-slate-100 text-slate-600 border-slate-300'
                            : isExpired
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        <Clock className="w-3 h-3 mr-1" />
                        {!isAsmOpen
                          ? 'Đã đóng nộp'
                          : isExpired
                          ? 'Hết hạn nộp'
                          : 'Đang mở nộp'}
                      </span>
                    </div>

                    <span className="inline-flex items-center text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      <Award className="w-3 h-3 mr-1 text-amber-500" />
                      Thang {assignment.maxScore} · Đạt ≥{' '}
                      {getEffectivePassingScore(
                        assignment.maxScore,
                        assignment.passingScore
                      )}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 line-clamp-1">
                    {assignment.title}
                  </h3>

                  {assignment.instructions && (
                    <p className="mt-2 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {assignment.instructions}
                    </p>
                  )}

                  {assignment.attachmentUrl && (
                    <a
                      href={assignment.attachmentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2.5 inline-flex items-center text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      <Paperclip className="w-3.5 h-3.5 mr-1" />
                      {assignment.attachmentName || 'Tài liệu đề bài đính kèm'}
                    </a>
                  )}

                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      Hạn: {new Date(assignment.dueDate).toLocaleString('vi-VN')}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {allowLate ? 'Cho phép nộp trễ (90%)' : 'Khóa nộp khi quá hạn'}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center text-xs text-slate-600 font-medium gap-3">
                    <span className="flex items-center">
                      <Users className="w-3.5 h-3.5 mr-1 text-indigo-500" />
                      {assignment.submissionCount || 0} bài đã nộp
                    </span>
                    {(assignment.ungradedCount || 0) > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        {assignment.ungradedCount} chờ chấm
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer actions */}
                <div className="p-3.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={togglingId === assignment._id}
                      onClick={() => handleToggleVisibility(assignment)}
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
                      disabled={togglingId === assignment._id}
                      onClick={() => handleToggleOpen(assignment)}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 transition"
                      title={isAsmOpen ? 'Đóng nộp bài' : 'Mở nộp bài'}
                    >
                      {isAsmOpen ? (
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
                      onClick={() => openEditModal(assignment)}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 transition"
                    >
                      <Edit className="w-3.5 h-3.5 mr-1 text-slate-500" />
                      Sửa
                    </button>

                    <button
                      type="button"
                      onClick={() => setAssignmentToDelete(assignment)}
                      className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      Xóa
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/teacher/assignments/${assignment._id}/grade`)}
                      className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
                    >
                      <CheckCircle className="w-3.5 h-3.5 mr-1" />
                      Chấm điểm
                      <ExternalLink className="w-3 h-3 ml-1" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MODAL TẠO / SỬA BÀI TẬP ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                {editingAssignment ? (
                  <>
                    <Edit className="w-4 h-4 mr-2 text-indigo-600" />
                    Chỉnh sửa bài tập
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2 text-indigo-600" />
                    Giao bài tập mới cho khóa học
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignment} className="p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
                  {formError}
                </div>
              )}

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
                  {editingHasSubmissions && (
                    <p className="text-[11px] text-indigo-600 mt-1">
                      Đổi hạn nộp sẽ tự động tính lại trạng thái nộp trễ cho các bài đã nộp.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Điểm tối đa <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    step="0.5"
                    required
                    disabled={editingHasSubmissions}
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-500"
                  />
                  {editingHasSubmissions && (
                    <p className="text-[11px] text-amber-600 mt-1 flex items-center">
                      <Lock className="w-3 h-3 mr-1" />
                      Đã có SV nộp bài nên khóa đổi maxScore.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Điểm đạt tối thiểu (Mặc định 40% = {getEffectivePassingScore(Number(maxScore) || 10)})
                </label>
                <input
                  type="number"
                  min="0"
                  max={maxScore || 10}
                  step="0.1"
                  value={passingScoreInput}
                  onChange={(e) => setPassingScoreInput(e.target.value)}
                  placeholder={`Để trống để dùng mặc định 40% (${getEffectivePassingScore(Number(maxScore) || 10)})`}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hướng dẫn làm bài &amp; Yêu cầu
                </label>
                <textarea
                  rows={4}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Mô tả chi tiết yêu cầu bài tập, định dạng nộp file hoặc link Github..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                />
              </div>

              {/* Đính kèm file PDF hoặc link đề bài */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 flex items-center">
                    <Paperclip className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
                    Đính kèm file PDF hoặc link đề bài (tùy chọn)
                  </span>
                  <label className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 cursor-pointer transition">
                    {isUploadingPdf ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                        Đang tải...
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5 mr-1" />
                        Tải PDF đề bài
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handlePdfUpload}
                      disabled={isUploadingPdf}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  type="url"
                  value={attachmentUrl}
                  onChange={(e) => setAttachmentUrl(e.target.value)}
                  placeholder="Hoặc dán đường dẫn link đề bài (Google Docs, GitHub, PDF...)"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />

                {attachmentUrl && (
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={attachmentName}
                      onChange={(e) => setAttachmentName(e.target.value)}
                      placeholder="Tên hiển thị của tài liệu (VD: Đề bài Lab 01.pdf)"
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setAttachmentUrl('');
                        setAttachmentName('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-xs text-rose-600 hover:underline px-2"
                    >
                      Gỡ
                    </button>
                  </div>
                )}
              </div>

              {/* Trạng thái hiển thị & đóng mở */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Chế độ hiển thị với học viên
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVisibility('private')}
                      className={`flex items-center justify-center px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                        visibility === 'private'
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <EyeOff className="w-3.5 h-3.5 mr-1.5" />
                      Private (Ẩn)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility('public')}
                      className={`flex items-center justify-center px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                        visibility === 'public'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5" />
                      Public (Hiện)
                    </button>
                  </div>
                </div>

                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isOpen}
                    onChange={(e) => setIsOpen(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    Mở cho phép sinh viên nộp bài
                  </span>
                </label>

                <label className="flex items-center space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowLateSubmission}
                    onChange={(e) => setAllowLateSubmission(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600"
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    Cho phép nộp trễ sau hạn (giới hạn tối đa 90% điểm)
                  </span>
                </label>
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
                  disabled={isSubmitting || isUploadingPdf}
                  className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      Đang lưu...
                    </>
                  ) : editingAssignment ? (
                    'Lưu thay đổi'
                  ) : (
                    'Tạo bài tập'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL XÁC NHẬN XÓA BÀI TẬP ================= */}
      {assignmentToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center">
              Xác nhận xóa bài tập
            </h3>
            <p className="mt-2 text-sm text-slate-500 text-center leading-relaxed">
              Bạn có chắc chắn muốn xóa bài tập{' '}
              <strong className="text-slate-800">"{assignmentToDelete.title}"</strong>?
              {(assignmentToDelete.submissionCount || 0) > 0 && (
                <span className="block mt-1.5 text-rose-600 font-semibold">
                  Cảnh báo: {assignmentToDelete.submissionCount} bài nộp của sinh viên sẽ bị xóa vĩnh viễn và tiến độ khóa học sẽ được đồng bộ lại.
                </span>
              )}
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                type="button"
                onClick={() => setAssignmentToDelete(null)}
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

export default ManageAssignments;
