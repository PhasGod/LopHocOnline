import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import { useToast } from '../../components/Toast';
import type { Assignment, Submission } from '../../types';
import {
  convertScale10ToScale4,
  convertToScale10,
  getEffectivePassingScore,
  getLateMaxScore,
  isAssignmentPassed,
} from '../../utils/gradeScale';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Award,
  MessageSquare,
  FileText,
  Loader2,
  X,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

export const GradeSubmissions: React.FC = () => {
  const { id: assignmentId } = useParams<{ id: string }>();
  const { success, error: showError } = useToast();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modal Chấm điểm
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [gradeInput, setGradeInput] = useState<string>('');
  const [feedbackInput, setFeedbackInput] = useState<string>('');
  const [isSubmittingGrade, setIsSubmittingGrade] = useState<boolean>(false);
  const [gradeError, setGradeError] = useState<string | null>(null);

  // Modal xem chi tiết văn bản bài làm
  const [viewingTextContent, setViewingTextContent] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!assignmentId) return;
    try {
      setIsLoading(true);
      const [assignmentData, submissionList] = await Promise.all([
        teacherApi.getAssignmentById(assignmentId),
        teacherApi.getSubmissions(assignmentId),
      ]);
      setAssignment(assignmentData);
      setSubmissions(submissionList);
    } catch {
      showError('Không thể tải thông tin bài tập hoặc danh sách bài nộp.');
    } finally {
      setIsLoading(false);
    }
  }, [assignmentId, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Mở modal chấm điểm
  const handleOpenGradeModal = (sub: Submission) => {
    setSelectedSubmission(sub);
    setGradeInput(sub.grade !== undefined && sub.grade !== null ? String(sub.grade) : '');
    setFeedbackInput(sub.feedback || '');
    setGradeError(null);
  };

  // Lưu điểm & nhận xét
  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setGradeError(null);

    if (!selectedSubmission) return;

    if (gradeInput.trim() === '') {
      setGradeError('Vui lòng nhập điểm số');
      return;
    }

    const numericGrade = Number(gradeInput);
    if (isNaN(numericGrade) || numericGrade < 0) {
      setGradeError('Điểm số phải là một số không âm');
      return;
    }

    const max = assignment?.maxScore || 10;
    const isSelectedLate = Boolean(
      selectedSubmission.isLate ||
        (assignment?.dueDate &&
          new Date(selectedSubmission.submittedAt) > new Date(assignment.dueDate))
    );
    const allowedMax = isSelectedLate ? getLateMaxScore(max) : max;
    if (numericGrade > allowedMax) {
      setGradeError(
        isSelectedLate
          ? `Bài nộp trễ bị giới hạn tối đa 90% điểm (${allowedMax}/${max})`
          : `Điểm số không được vượt quá điểm tối đa (${max})`
      );
      return;
    }

    try {
      setIsSubmittingGrade(true);
      const updated = await teacherApi.gradeSubmission(selectedSubmission._id, {
        grade: numericGrade,
        feedback: feedbackInput.trim() || undefined,
      });

      success(
        'Chấm điểm thành công',
        `Đã lưu điểm ${numericGrade}/${max} cho sinh viên.`
      );

      // Cập nhật state nội bộ
      setSubmissions((prev) =>
        prev.map((s) => (s._id === updated._id ? { ...s, grade: numericGrade, feedback: feedbackInput.trim() } : s))
      );

      setSelectedSubmission(null);
    } catch {
      setGradeError('Lưu điểm thất bại. Vui lòng kiểm tra lại!');
    } finally {
      setIsSubmittingGrade(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Đang tải danh sách bài nộp...</p>
      </div>
    );
  }

  const courseTitle =
    typeof assignment?.course === 'object' && assignment.course
      ? assignment.course.title
      : 'Khóa học';

  const courseId =
    typeof assignment?.course === 'object' && assignment.course
      ? assignment.course._id
      : (assignment?.course as string);

  const gradedCount = submissions.filter((s) => s.grade !== undefined && s.grade !== null).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          to={courseId ? `/teacher/courses/${courseId}/assignments` : '/teacher/dashboard'}
          className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Quay lại danh sách bài tập ({courseTitle})
        </Link>
      </div>

      {/* Assignment Overview Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
              Bài tập khóa học
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
              {assignment?.title}
            </h1>
            {assignment?.instructions && (
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-3xl">
                {assignment.instructions}
              </p>
            )}
          </div>

          <div className="flex flex-wrap md:flex-col gap-3 shrink-0">
            <div className="inline-flex items-center text-xs font-bold text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
              <Award className="w-4 h-4 mr-1.5 text-amber-500" />
              Thang điểm: {assignment?.maxScore || 10} (Đạt ≥ {getEffectivePassingScore(assignment?.maxScore || 10, assignment?.passingScore)})
            </div>

            <div className="inline-flex items-center text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              <Clock className="w-4 h-4 mr-1.5 text-slate-500" />
              Hạn: {assignment?.dueDate ? new Date(assignment.dueDate).toLocaleString('vi-VN') : ''}
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-slate-400 font-semibold uppercase">Tổng số bài nộp</p>
            <p className="text-xl font-bold text-slate-800 mt-0.5">{submissions.length} bài</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-semibold uppercase">Đã chấm điểm</p>
            <p className="text-xl font-bold text-emerald-600 mt-0.5">{gradedCount} bài</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 font-semibold uppercase">Chưa chấm</p>
            <p className="text-xl font-bold text-amber-600 mt-0.5">{submissions.length - gradedCount} bài</p>
          </div>
        </div>
      </div>

      {/* Submissions Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Danh sách bài nộp của sinh viên ({submissions.length})
          </h2>
        </div>

        {submissions.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">Chưa có sinh viên nào nộp bài</h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Khi học viên nộp bài văn bản hoặc tải file lên, bài làm sẽ hiển thị tại danh sách này để thầy/cô chấm điểm.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Sinh viên</th>
                  <th className="py-3.5 px-6">Thời gian nộp</th>
                  <th className="py-3.5 px-6">Bài nộp (File / Văn bản)</th>
                  <th className="py-3.5 px-6">Điểm số</th>
                  <th className="py-3.5 px-6">Nhận xét</th>
                  <th className="py-3.5 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {submissions.map((sub) => {
                  const student = sub.student;
                  const studentName = typeof student === 'object' && student ? student.name : 'Sinh viên';
                  const studentEmail = typeof student === 'object' && student ? student.email : '';
                  const avatar = typeof student === 'object' && student && 'avatar' in student ? student.avatar : undefined;

                  const maxScore = assignment?.maxScore || 10;
                  const isLate = Boolean(
                    sub.isLate ||
                      (assignment?.dueDate &&
                        new Date(sub.submittedAt) > new Date(assignment.dueDate))
                  );

                  const isGraded = sub.grade !== undefined && sub.grade !== null;
                  const passed = isGraded
                    ? isAssignmentPassed(sub.grade, maxScore, assignment?.passingScore)
                    : false;
                  const scale4 = isGraded
                    ? convertScale10ToScale4(convertToScale10(sub.grade!, maxScore))
                    : null;

                  return (
                    <tr key={sub._id} className="hover:bg-slate-50/70 transition">
                      {/* Student info */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0">
                            {avatar ? (
                              <img src={avatar} alt={studentName} className="w-full h-full rounded-full object-cover" />
                            ) : (
                              studentName.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 leading-snug">{studentName}</p>
                            <p className="text-xs text-slate-400">{studentEmail}</p>
                          </div>
                        </div>
                      </td>

                      {/* Submitted At */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <p className="text-xs text-slate-700 font-medium">
                          {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                        </p>
                        {isLate ? (
                          <span className="inline-block mt-0.5 text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                            Trễ (Tối đa 90%)
                          </span>
                        ) : (
                          <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Đúng hạn
                          </span>
                        )}
                      </td>

                      {/* Content preview */}
                      <td className="py-4 px-6">
                        <div className="flex flex-col gap-1.5 max-w-xs">
                          {sub.fileUrl && (
                            <a
                              href={sub.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5 mr-1 shrink-0" />
                              Xem tệp / URL đính kèm
                            </a>
                          )}
                          {sub.textContent && (
                            <button
                              onClick={() => setViewingTextContent(sub.textContent || '')}
                              className="inline-flex items-center text-left text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded transition truncate"
                              title="Bấm để xem đầy đủ văn bản bài làm"
                            >
                              <FileText className="w-3 h-3 mr-1 shrink-0 text-slate-500" />
                              <span className="truncate">{sub.textContent}</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Grade */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        {isGraded ? (
                          <div className="flex flex-col gap-1">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold border w-fit ${
                                passed
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-600 border-rose-200'
                              }`}
                            >
                              {passed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5 mr-1 text-rose-600" />
                              )}
                              {sub.grade} / {maxScore} · {passed ? 'Đạt' : 'Không đạt'}
                            </span>
                            {scale4 && (
                              <span className="text-[11px] font-semibold text-slate-500 pl-1">
                                Hệ 4: {scale4.gpa4.toFixed(1)}/4.0 ({scale4.letterGrade})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3.5 h-3.5 mr-1 text-amber-500" />
                            Chưa chấm
                          </span>
                        )}
                      </td>

                      {/* Feedback */}
                      <td className="py-4 px-6 max-w-xs">
                        {sub.feedback ? (
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                            "{sub.feedback}"
                          </p>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Chưa có nhận xét</span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenGradeModal(sub)}
                          className={`inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                            isGraded
                              ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                              : 'text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm'
                          }`}
                        >
                          <Award className="w-3.5 h-3.5 mr-1" />
                          {isGraded ? 'Sửa điểm' : 'Chấm điểm'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ================= MODAL CHẤM ĐIỂM ================= */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center">
                  <Award className="w-4 h-4 mr-2 text-indigo-600" />
                  Chấm điểm & Phản hồi bài nộp
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sinh viên: <span className="font-semibold text-slate-800">
                    {typeof selectedSubmission.student === 'object' && selectedSubmission.student
                      ? selectedSubmission.student.name
                      : 'Sinh viên'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Submission preview inside modal */}
            <div className="my-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Nội dung bài nộp:
              </p>
              {selectedSubmission.fileUrl && (
                <div>
                  <a
                    href={selectedSubmission.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5 mr-1" />
                    Mở đường dẫn tệp: {selectedSubmission.fileUrl}
                  </a>
                </div>
              )}
              {selectedSubmission.textContent && (
                <div className="p-2.5 rounded bg-white border border-slate-200 text-xs text-slate-700 max-h-32 overflow-y-auto whitespace-pre-wrap">
                  {selectedSubmission.textContent}
                </div>
              )}
            </div>

            {gradeError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
                {gradeError}
              </div>
            )}

            {(() => {
              const modalMax = assignment?.maxScore || 10;
              const isModalLate = Boolean(
                selectedSubmission.isLate ||
                  (assignment?.dueDate &&
                    new Date(selectedSubmission.submittedAt) > new Date(assignment.dueDate))
              );
              const modalAllowedMax = isModalLate ? getLateMaxScore(modalMax) : modalMax;
              const previewVal = gradeInput.trim() !== '' ? Number(gradeInput) : null;
              const hasPreview = previewVal !== null && !Number.isNaN(previewVal) && previewVal >= 0;
              const preview10 = hasPreview ? convertToScale10(previewVal!, modalMax) : null;
              const preview4 = preview10 !== null ? convertScale10ToScale4(preview10) : null;
              const previewPassed = hasPreview
                ? isAssignmentPassed(previewVal, modalMax, assignment?.passingScore)
                : false;

              return (
                <>
                  {isModalLate && (
                    <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center">
                      <AlertCircle className="w-4 h-4 mr-2 shrink-0 text-amber-600" />
                      <span>
                        Bài nộp <strong>Trễ</strong>: điểm tối đa bị giới hạn còn <strong>90%</strong> ({modalAllowedMax}/{modalMax} điểm).
                      </span>
                    </div>
                  )}

                  <form onSubmit={handleSaveGrade} className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-700">
                          Điểm số (0 - {modalAllowedMax}{isModalLate ? ` / ${modalMax}` : ''}) <span className="text-rose-500">*</span>
                        </label>
                        <span className="text-[11px] text-slate-400 flex items-center">
                          <HelpCircle className="w-3 h-3 mr-1" />
                          Đạt từ {getEffectivePassingScore(modalMax, assignment?.passingScore)} điểm
                        </span>
                      </div>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max={modalAllowedMax}
                        required
                        value={gradeInput}
                        onChange={(e) => setGradeInput(e.target.value)}
                        placeholder={`VD: ${Math.floor(modalAllowedMax * 0.8)}`}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm font-semibold"
                      />
                      {hasPreview && preview4 && (
                        <div className="mt-2 flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                          <span className="text-slate-600 font-medium">
                            Hệ 10: <strong>{preview10}/10</strong> · Hệ 4: <strong>{preview4.gpa4.toFixed(1)}/4.0 ({preview4.letterGrade})</strong>
                          </span>
                          <span className={`font-bold ${previewPassed ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {previewPassed ? 'Đạt' : 'Không đạt'}
                          </span>
                        </div>
                      )}
                    </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lời nhận xét & Góp ý (Feedback)
                </label>
                <textarea
                  rows={4}
                  value={feedbackInput}
                  onChange={(e) => setFeedbackInput(e.target.value)}
                  placeholder="Ghi nhận xét ưu điểm, những chỗ cần cải thiện cho sinh viên..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm leading-relaxed"
                />
              </div>

              <div className="pt-2 flex space-x-3">
                <button
                  type="button"
                  onClick={() => setSelectedSubmission(null)}
                  disabled={isSubmittingGrade}
                  className="flex-1 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingGrade}
                  className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition disabled:opacity-50"
                >
                  {isSubmittingGrade ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    'Lưu điểm & Nhận xét'
                  )}
                </button>
              </div>
            </form>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ================= MODAL XEM VĂN BẢN BÀI LÀM ================= */}
      {viewingTextContent && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center">
                <MessageSquare className="w-4 h-4 mr-2 text-indigo-600" />
                Nội dung bài làm của sinh viên
              </h3>
              <button
                type="button"
                onClick={() => setViewingTextContent(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 max-h-96 overflow-y-auto whitespace-pre-wrap leading-relaxed font-mono">
              {viewingTextContent}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingTextContent(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GradeSubmissions;
