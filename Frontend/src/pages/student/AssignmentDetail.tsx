import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { uploadApi } from '../../api/uploadApi';
import type { Assignment, Submission, Course } from '../../types';
import {
  convertScale10ToScale4,
  convertToScale10,
  getEffectivePassingScore,
  getLateMaxScore,
  isAssignmentPassed,
} from '../../utils/gradeScale';
import {
  ArrowLeft,
  Calendar,
  Award,
  FileText,
  Send,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  MessageSquare,
  Clock,
  Loader2,
  Paperclip,
  Sparkles,
  HelpCircle,
  BookOpen,
  Upload,
  Trash2,
  X,
  Lock,
} from 'lucide-react';

export const AssignmentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);

  // Form states
  const [textContent, setTextContent] = useState<string>('');
  const [fileUrl, setFileUrl] = useState<string>('');
  const [isUploadingPdf, setIsUploadingPdf] = useState<boolean>(false);
  const [uploadedPdfName, setUploadedPdfName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [currentTime] = useState<number>(() => Date.now());
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Xử lý tải lên file PDF bài làm
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setFeedbackMessage({
        type: 'error',
        text: 'Chỉ chấp nhận tệp định dạng PDF (.pdf)!',
      });
      return;
    }

    try {
      setIsUploadingPdf(true);
      setFeedbackMessage(null);
      const url = await uploadApi.uploadPdf(file);
      setFileUrl(url);
      setUploadedPdfName(file.name);
      setFeedbackMessage({
        type: 'success',
        text: `Đã tải lên tệp "${file.name}" thành công!`,
      });
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { error?: string; message?: string } } };
      const serverMsg =
        errorObj.response?.data?.error ||
        errorObj.response?.data?.message ||
        'Không thể tải lên file PDF. Vui lòng thử lại!';
      setFeedbackMessage({
        type: 'error',
        text: serverMsg,
      });
    } finally {
      setIsUploadingPdf(false);
    }
  };

  // Gỡ file PDF bài làm để chọn lại
  const handleRemovePdf = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setUploadedPdfName(null);
    setFileUrl('');
    setFeedbackMessage(null);
  };

  // 1. Tải chi tiết bài tập và bài nộp của học viên
  useEffect(() => {
    let isMounted = true;

    const fetchAssignmentAndSubmission = async () => {
      if (!id) return;
      setIsLoading(true);
      try {
        const [asmData, subData] = await Promise.all([
          studentApi.getAssignmentById(id),
          studentApi.getMySubmission(id),
        ]);

        if (isMounted) {
          setAssignment(asmData);
          if (subData) {
            setSubmission(subData);
            setTextContent(subData.textContent || '');
            setFileUrl(subData.fileUrl || '');
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải bài tập:', err);
        if (isMounted) {
          setFeedbackMessage({
            type: 'error',
            text: 'Không thể tải thông tin bài tập hoặc phiên làm việc đã hết hạn.',
          });
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchAssignmentAndSubmission();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Tự ẩn thông báo sau 4 giây
  useEffect(() => {
    if (feedbackMessage) {
      const timer = setTimeout(() => {
        setFeedbackMessage(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [feedbackMessage]);

  // 2. Xử lý nộp bài tập (Submit/Update)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    if (!textContent.trim() && !fileUrl.trim()) {
      setFeedbackMessage({
        type: 'error',
        text: 'Vui lòng nhập nội dung bài làm (textContent) hoặc cung cấp đường dẫn tệp tài liệu (fileUrl)!',
      });
      return;
    }

    setIsSubmitting(true);
    setFeedbackMessage(null);

    try {
      const updatedSubmission = await studentApi.submitAssignment(id, {
        textContent: textContent.trim(),
        fileUrl: fileUrl.trim(),
      });

      setSubmission(updatedSubmission);
      setFeedbackMessage({
        type: 'success',
        text: submission ? 'Đã cập nhật bài nộp thành công!' : 'Chúc mừng bạn đã nộp bài tập thành công!',
      });
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { error?: string; message?: string } } };
      const serverMsg =
        errorObj.response?.data?.error ||
        errorObj.response?.data?.message ||
        'Nộp bài thất bại. Vui lòng kiểm tra lại kết nối!';

      setFeedbackMessage({
        type: 'error',
        text: serverMsg,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm font-medium text-slate-500">Đang tải chi tiết bài tập...</p>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Không tìm thấy bài tập</h2>
        <p className="mt-2 text-sm text-slate-500">Bài tập này có thể đã bị xóa hoặc không hợp lệ.</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-6 inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Quay lại trang trước
        </button>
      </div>
    );
  }

  const courseObj = typeof assignment.course === 'object' ? (assignment.course as Course) : null;
  const courseId = courseObj?._id || (typeof assignment.course === 'string' ? assignment.course : null);
  const courseTitle = courseObj?.title || 'Khóa học';

  const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : null;
  const isOverdue = dueDate ? dueDate.getTime() < currentTime : false;
  const isGraded = submission && typeof submission.grade === 'number';
  const passingScore = getEffectivePassingScore(
    assignment.maxScore,
    assignment.passingScore
  );
  const lateMaxScore = getLateMaxScore(assignment.maxScore);
  const passed = isGraded
    ? isAssignmentPassed(
        submission.grade,
        assignment.maxScore,
        assignment.passingScore
      )
    : false;
  const score10 = isGraded
    ? convertToScale10(submission.grade!, assignment.maxScore)
    : null;
  const scale4 = score10 !== null ? convertScale10ToScale4(score10) : null;
  const isLateSubmission = Boolean(
    submission?.isLate ||
      (submission && dueDate && new Date(submission.submittedAt) > dueDate)
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Breadcrumb quay lại */}
      <div className="mb-6 flex items-center space-x-2 text-xs sm:text-sm text-slate-500">
        {courseId ? (
          <Link to={`/courses/${courseId}`} className="hover:text-indigo-600 transition flex items-center">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Về khóa học: {courseTitle}
          </Link>
        ) : (
          <button onClick={() => navigate(-1)} className="hover:text-indigo-600 transition flex items-center">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Quay lại
          </button>
        )}
        <span>/</span>
        <span className="text-slate-800 font-semibold truncate max-w-xs">{assignment.title}</span>
      </div>

      {/* Thông báo Feedback nổi */}
      {feedbackMessage && (
        <div
          className={`mb-6 p-4 rounded-2xl flex items-center justify-between shadow-sm border transition-all duration-300 ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <div className="flex items-center space-x-3">
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            )}
            <span className="text-sm font-medium">{feedbackMessage.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-xs font-semibold underline hover:opacity-75 ml-4"
          >
            Đóng
          </button>
        </div>
      )}

      {/* KHỐI 1: THÔNG TIN BÀI TẬP VÀ HƯỚNG DẪN */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex-1">
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              <BookOpen className="w-4 h-4" />
              <span>{courseTitle}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {assignment.title}
            </h1>
          </div>

          {/* Badge thang điểm tối đa & điểm đạt */}
          <div className="flex items-center space-x-2 bg-gradient-to-r from-violet-50 to-indigo-50 border border-indigo-100 px-4 py-2.5 rounded-2xl self-start">
            <Award className="w-5 h-5 text-indigo-600 flex-shrink-0" />
            <div className="flex flex-col text-right">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">
                Thang điểm {assignment.maxScore} · Đạt từ {passingScore}
              </span>
              <span className="text-lg font-black text-indigo-700 leading-tight">
                {assignment.maxScore} điểm
              </span>
            </div>
          </div>
        </div>

        {/* Hạn nộp bài & Trạng thái thời gian */}
        <div className="mt-5 flex flex-wrap items-center gap-4 text-xs sm:text-sm">
          <div className="flex items-center font-medium bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-100 text-slate-600">
            <Calendar className="w-4 h-4 mr-2 text-slate-400" />
            <span>
              Hạn nộp:{' '}
              <strong className="text-slate-800">
                {dueDate ? dueDate.toLocaleString('vi-VN') : 'Không giới hạn thời gian'}
              </strong>
            </span>
          </div>

          {dueDate && (
            <div
              className={`flex items-center px-3.5 py-2 rounded-xl text-xs font-bold border ${
                isOverdue
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5 mr-1.5" />
              <span>
                {isOverdue
                  ? `Quá hạn (Nộp trễ tối đa ${lateMaxScore}/${assignment.maxScore} điểm)`
                  : 'Đang trong thời hạn nộp'}
              </span>
            </div>
          )}
        </div>

        {/* Hướng dẫn chi tiết bài tập */}
        <div className="mt-6 pt-6 border-t border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center">
            <FileText className="w-4 h-4 mr-2 text-indigo-600" />
            Hướng dẫn chi tiết từ Giảng viên
          </h3>
          <div className="bg-slate-50/70 p-5 rounded-2xl border border-slate-100 text-slate-700 leading-relaxed text-sm whitespace-pre-line">
            {assignment.instructions || 'Giảng viên chưa cung cấp hướng dẫn văn bản cho bài tập này.'}
          </div>

          {assignment.attachmentUrl && (
            <div className="mt-4">
              <a
                href={assignment.attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center px-4 py-2.5 rounded-xl text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition"
              >
                <Paperclip className="w-4 h-4 mr-2" />
                {assignment.attachmentName || 'Xem tài liệu đề bài đính kèm'}
                <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* KHỐI 2: KHỐI KẾT QUẢ CHẤM ĐIỂM & NHẬN XÉT CỦA GIẢNG VIÊN (NỔI BẬT) */}
      {isGraded ? (
        <div
          className={`rounded-3xl border-2 p-6 sm:p-8 shadow-lg mb-8 animate-fadeIn ${
            passed
              ? 'bg-gradient-to-br from-emerald-50 via-teal-50 to-emerald-100/50 border-emerald-300 shadow-emerald-100/60'
              : 'bg-gradient-to-br from-rose-50 via-red-50 to-rose-100/50 border-rose-300 shadow-rose-100/60'
          }`}
        >
          <div
            className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 pb-6 border-b ${
              passed ? 'border-emerald-200/80' : 'border-rose-200/80'
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span
                  className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm text-white ${
                    passed ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{passed ? 'Kết quả: Đạt' : 'Kết quả: Không đạt'}</span>
                </span>
                {isLateSubmission && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold">
                    Nộp trễ (Tối đa 90%)
                  </span>
                )}
              </div>

              <h2
                className={`text-xl sm:text-2xl font-black ${
                  passed ? 'text-emerald-950' : 'text-rose-700'
                }`}
              >
                {passed ? 'Chúc mừng, bài làm đã đạt yêu cầu!' : 'Không đạt — Cần làm và nộp lại'}
              </h2>
              <p
                className={`mt-1 text-xs sm:text-sm ${
                  passed ? 'text-emerald-800' : 'text-rose-700'
                }`}
              >
                {passed
                  ? 'Bài tập này đã được tính hoàn thành vào tiến độ khóa học của bạn.'
                  : `Điểm đạt tối thiểu là ${passingScore}/${assignment.maxScore} (40%). Bạn có thể chỉnh sửa và nộp lại ở bên dưới.`}
              </p>
            </div>

            {/* Huy hiệu điểm số hệ 10 & quy đổi hệ 4 */}
            <div
              className={`flex items-center space-x-3 bg-white p-4 rounded-2xl border shadow-md ${
                passed ? 'border-emerald-200' : 'border-rose-200'
              }`}
            >
              <div
                className={`w-14 h-14 rounded-2xl text-white flex items-center justify-center font-black text-2xl shadow-inner ${
                  passed
                    ? 'bg-gradient-to-tr from-emerald-500 to-teal-600'
                    : 'bg-gradient-to-tr from-rose-500 to-red-600'
                }`}
              >
                {submission.grade}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-400 uppercase">
                  Hệ 10: {score10}/10
                </span>
                <span className="text-lg font-black text-slate-800">
                  / {assignment.maxScore} Điểm
                </span>
                {scale4 && (
                  <span
                    className={`text-xs font-bold ${
                      passed ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    Hệ 4: {scale4.gpa4.toFixed(1)} / 4.0 ({scale4.letterGrade})
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Lời nhận xét (Feedback) từ giảng viên */}
          <div className="mt-6">
            <h4
              className={`text-xs font-bold uppercase tracking-wider mb-2 flex items-center ${
                passed ? 'text-emerald-900' : 'text-rose-900'
              }`}
            >
              <MessageSquare
                className={`w-4 h-4 mr-1.5 ${
                  passed ? 'text-emerald-700' : 'text-rose-700'
                }`}
              />
              Lời nhận xét từ Giảng viên:
            </h4>
            <div
              className={`bg-white/90 p-5 rounded-2xl border text-sm sm:text-base leading-relaxed italic shadow-inner ${
                passed
                  ? 'border-emerald-200 text-emerald-950'
                  : 'border-rose-200 text-rose-950'
              }`}
            >
              {submission.feedback ? (
                `“${submission.feedback}”`
              ) : (
                <span className="text-slate-500 not-italic">
                  Giảng viên không để lại lời nhận xét bổ sung.
                </span>
              )}
            </div>
          </div>
        </div>
      ) : submission ? (
        /* Đã nộp nhưng đang chờ chấm điểm */
        <div className="bg-blue-50/80 rounded-3xl border border-blue-200 p-6 mb-8 flex items-center space-x-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Clock className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-blue-900">Bài làm đang chờ giảng viên chấm điểm</h3>
              {isLateSubmission && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold">
                  Trễ
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-blue-700">
              Bạn đã nộp bài vào lúc{' '}
              <strong className="font-semibold">
                {new Date(submission.submittedAt).toLocaleString('vi-VN')}
              </strong>
              . Điểm số và nhận xét sẽ được hiển thị ngay khi giảng viên hoàn tất đánh giá.
            </p>
          </div>
        </div>
      ) : null}

      {/* KHỐI 3: FORM NỘP BÀI TẬP */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
        <div className="pb-4 mb-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {submission ? 'Bài nộp của bạn' : 'Nộp bài tập'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              {passed
                ? 'Bài tập đã được chấm Đạt nên hệ thống đã khóa nộp lại.'
                : submission
                ? isOverdue
                  ? 'Bạn có thể nộp lại bài làm, nhưng do đã quá hạn nên bài nộp lại sẽ bị đánh dấu "Trễ" (tối đa 90% điểm).'
                  : 'Bạn có thể chỉnh sửa và cập nhật lại bài làm nếu cần.'
                : 'Nhập nội dung trả lời văn bản hoặc đính kèm đường dẫn tệp tài liệu bài làm.'}
            </p>
          </div>

          {submission && (
            <div className="flex items-center gap-2">
              {isLateSubmission && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200">
                  Trễ
                </span>
              )}
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Đã nộp bài
              </span>
            </div>
          )}
        </div>

        {passed ? (
          <div className="p-6 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex items-center space-x-3 text-emerald-900">
            <Lock className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="text-sm">
              <p className="font-bold">Đã khóa nộp lại bài</p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Bạn đã đạt {submission?.grade}/{assignment.maxScore} điểm (hệ 4: {scale4?.gpa4.toFixed(1)} · {scale4?.letterGrade}). Không cần nộp lại bài tập này.
              </p>
            </div>
          </div>
        ) : assignment.isOpen === false ||
          (isOverdue && assignment.allowLateSubmission === false) ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 flex items-center space-x-3 text-slate-700">
            <Lock className="w-5 h-5 text-slate-500 shrink-0" />
            <div className="text-sm">
              <p className="font-bold">
                {assignment.isOpen === false
                  ? 'Bài tập đã được giảng viên đóng'
                  : 'Bài tập đã quá hạn nộp'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {assignment.isOpen === false
                  ? 'Giảng viên đã ngừng nhận bài nộp cho bài tập này.'
                  : 'Giảng viên không cho phép nộp trễ sau hạn chót.'}
              </p>
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Textarea nhập nội dung trả lời */}
          <div>
            <label htmlFor="textContent" className="block text-sm font-bold text-slate-700 mb-2">
              Nội dung trả lời bài tập (textContent)
            </label>
            <textarea
              id="textContent"
              rows={7}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Nhập nội dung trả lời, bài giải hoặc ghi chú chi tiết cho giảng viên..."
              className="w-full px-4 py-3 text-sm rounded-2xl border border-slate-200 bg-slate-50/40 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition leading-relaxed shadow-inner"
            />
          </div>

          {/* 2. Tải tệp PDF bài làm từ máy tính */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Tải lên tệp bài làm PDF (.pdf)
            </label>
            {uploadedPdfName ? (
              /* Khi đã tải lên thành công: hiển thị thông báo + nút Gỡ file / Chọn lại */
              <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 animate-fadeIn">
                <div className="flex items-center space-x-3 overflow-hidden">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="truncate">
                    <span className="text-sm font-bold text-slate-800 truncate block">{uploadedPdfName}</span>
                    <span className="text-xs text-emerald-700 mt-0.5 block">Đã tải lên hệ thống thành công</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRemovePdf}
                    className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 shadow-sm transition"
                    title="Gỡ file đính kèm này để chọn lại"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1.5 text-rose-500" />
                    Gỡ file / Chọn lại
                  </button>
                </div>
              </div>
            ) : (
              /* Khi chưa tải file: hiển thị ô kéo thả / click để chọn file */
              <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl p-5 text-center transition bg-slate-50/50">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  id="assignmentPdfInput"
                  disabled={isUploadingPdf}
                  onChange={handlePdfUpload}
                  className="hidden"
                />
                <label
                  htmlFor="assignmentPdfInput"
                  className="cursor-pointer flex flex-col items-center justify-center space-y-2"
                >
                  {isUploadingPdf ? (
                    <div className="flex items-center space-x-2 text-indigo-600 py-2">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <span className="text-sm font-semibold">Đang tải tệp PDF lên máy chủ...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-slate-600 py-1">
                      <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-1">
                        <Upload className="w-5 h-5" />
                      </div>
                      <span className="text-sm font-semibold text-indigo-600 hover:underline">
                        Bấm vào đây để chọn tệp PDF (.pdf) từ máy tính
                      </span>
                      <span className="text-xs text-slate-400 mt-0.5">
                        Tự động tải lên và lấy link tĩnh (tối đa 20MB)
                      </span>
                    </div>
                  )}
                </label>
              </div>
            )}
          </div>

          {/* 3. Input nhập đường dẫn tài liệu đính kèm (fileUrl) */}
          <div>
            <label htmlFor="fileUrl" className="block text-sm font-bold text-slate-700 mb-2">
              Đường dẫn tài liệu bài làm (fileUrl)
            </label>
            <div className="relative rounded-2xl shadow-inner">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Paperclip className="w-5 h-5" />
              </div>
              <input
                id="fileUrl"
                type="url"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="https://... hoặc link tệp sau khi tải lên ở trên"
                className="w-full pl-11 pr-4 py-3 text-sm rounded-2xl border border-slate-200 bg-slate-50/40 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
              />
            </div>
            <p className="mt-2 text-xs text-slate-400 flex items-center">
              <HelpCircle className="w-3.5 h-3.5 mr-1" />
              Tự động điền link file tĩnh sau khi upload, hoặc bạn có thể dán link Google Drive, OneDrive, GitHub...
            </p>
          </div>

          {/* Xem trước link tệp đính kèm nếu đã có */}
          {fileUrl && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2 truncate max-w-md">
                <Paperclip className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                <span className="text-xs font-medium text-slate-700 truncate">{fileUrl}</span>
              </div>
              <div className="flex items-center space-x-3 flex-shrink-0 ml-3">
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center"
                >
                  <span>Kiểm tra link</span>
                  <ExternalLink className="w-3.5 h-3.5 ml-1" />
                </a>
                <button
                  type="button"
                  onClick={handleRemovePdf}
                  className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                  title="Gỡ liên kết này"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Nút Submit / Update */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
            >
              Hủy
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center space-x-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition shadow-md shadow-indigo-200 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang gửi bài...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{submission ? 'Cập nhật bài nộp' : 'Nộp bài tập'}</span>
                </>
              )}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};

export default AssignmentDetail;
