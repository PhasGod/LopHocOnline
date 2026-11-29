import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/useAuth';
import type {
  Course,
  Assignment,
  Quiz,
  Material,
  Submission,
  CourseDetailMeta,
  Enrollment,
} from '../../types';
import {
  convertScale10ToScale4,
  convertToScale10,
  getEffectivePassingScore,
  isAssignmentPassed,
} from '../../utils/gradeScale';
import {
  BookOpen,
  FileText,
  Video,
  Download,
  ExternalLink,
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  AlertCircle,
  ArrowLeft,
  Loader2,
  User as UserIcon,
  ChevronRight,
  Award,
  PlayCircle,
  Layers,
  Lock,
  Trophy,
  HelpCircle,
  Home as HomeIcon,
  BarChart3,
} from 'lucide-react';
import { CourseGradesView } from '../../components/student/CourseGradesView';

/**
 * Trích xuất link nhúng YouTube từ nhiều định dạng URL khác nhau
 */
const getYouTubeEmbedUrl = (url?: string): string | null => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}?rel=0`;
  }
  return null;
};

export const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [courseMeta, setCourseMeta] = useState<CourseDetailMeta | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [submissionMap, setSubmissionMap] = useState<Record<string, Submission | null>>({});

  const [activeTab, setActiveTab] = useState<'home' | 'materials' | 'assignments' | 'quizzes' | 'grades'>('materials');
  const [selectedMaterialIndex, setSelectedMaterialIndex] = useState<number>(0);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isEnrolling, setIsEnrolling] = useState<boolean>(false);
  const [togglingMaterialId, setTogglingMaterialId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime] = useState<number>(() => Date.now());

  const fetchCourseData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const { course: courseData, meta } = await studentApi.getCourseDetailWithAccess(id);
      setCourse(courseData);
      setCourseMeta(meta);
      setEnrollment(meta.enrollment);

      if (meta.canAccessContent) {
        const [assignmentList, quizList] = await Promise.all([
          studentApi.getAssignments(id),
          studentApi.getQuizzes(id).catch(() => []),
        ]);
        setAssignments(assignmentList);
        setQuizzes(quizList);

        if (user?.role === 'student' && assignmentList.length > 0) {
          const map: Record<string, Submission | null> = {};
          await Promise.all(
            assignmentList.map(async (asm) => {
              try {
                const sub = await studentApi.getMySubmission(asm._id);
                map[asm._id] = sub;
              } catch {
                map[asm._id] = null;
              }
            })
          );
          setSubmissionMap(map);
        } else {
          setSubmissionMap({});
        }
      } else {
        setAssignments([]);
        setQuizzes([]);
        setSubmissionMap({});
      }
    } catch (err) {
      console.error('Lỗi khi tải chi tiết khóa học:', err);
      setErrorMessage('Không thể tải thông tin khóa học. Vui lòng kiểm tra lại liên kết hoặc thử lại sau!');
    } finally {
      setIsLoading(false);
    }
  }, [id, user?.role]);

  // 1. Tải thông tin khóa học, quyền truy cập và danh sách bài tập
  useEffect(() => {
    fetchCourseData();
  }, [fetchCourseData]);

  // Ghi danh trực tiếp tại trang chi tiết khóa học
  const handleEnrollHere = async () => {
    if (!id) return;
    setIsEnrolling(true);
    try {
      await studentApi.enrollCourse(id);
      await fetchCourseData();
    } catch (err) {
      console.error('Lỗi khi ghi danh khóa học:', err);
      setErrorMessage('Không thể ghi danh khóa học. Vui lòng thử lại!');
    } finally {
      setIsEnrolling(false);
    }
  };

  // Đánh dấu hoàn thành hoặc bỏ hoàn thành bài học
  const handleToggleMaterial = async (
    materialId: string | undefined,
    desiredCompleted?: boolean
  ): Promise<boolean> => {
    if (!id || !materialId || !courseMeta?.isEnrolled) return false;
    setTogglingMaterialId(materialId);
    try {
      const updatedEnrollment = await studentApi.toggleMaterialCompletion(
        id,
        materialId,
        desiredCompleted
      );
      setEnrollment(updatedEnrollment);
      return true;
    } catch (err) {
      console.error('Lỗi khi cập nhật tiến độ bài học:', err);
      return false;
    } finally {
      setTogglingMaterialId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="mt-4 text-sm font-medium text-slate-600">Đang tải nội dung khóa học...</p>
      </div>
    );
  }

  if (errorMessage || !course) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Không tìm thấy khóa học</h2>
        <p className="mt-2 text-sm text-slate-600">{errorMessage || 'Khóa học này không tồn tại hoặc đã bị xóa.'}</p>
        <div className="mt-6 flex justify-center space-x-3">
          <button
            onClick={() => navigate('/my-courses')}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
          >
            Quay lại khóa học của tôi
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const categoryName = typeof course.category === 'object' ? course.category?.name : 'Chung';
  const teacherName = typeof course.teacher === 'object' ? course.teacher?.name : 'Giảng viên';
  const materials = course.materials || [];
  const totalMaterialsCount = courseMeta?.totalMaterialsCount ?? materials.length;
  const canAccessContent = courseMeta?.canAccessContent ?? true;
  const isEnrolled = courseMeta?.isEnrolled ?? false;
  const isPendingApproval = courseMeta?.approvalStatus === 'pending';
  const progress = enrollment?.progress;
  const completedMaterialIds = new Set<string>(
    (enrollment?.completedMaterials || []).map((mId) => String(mId))
  );
  const selectedMaterial: Material | undefined = materials[selectedMaterialIndex];
  const isSelectedMaterialCompleted = Boolean(
    selectedMaterial?._id && completedMaterialIds.has(String(selectedMaterial._id))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Breadcrumb & Nút quay lại */}
      <div className="mb-6 flex items-center space-x-2 text-xs sm:text-sm text-slate-600">
        <Link to="/my-courses" className="hover:text-blue-600 transition flex items-center">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Khóa học của tôi
        </Link>
        <span>/</span>
        <span className="text-slate-900 font-semibold truncate max-w-xs sm:max-w-md">{course.title}</span>
      </div>

      {/* Course Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          <div className="flex-1">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100 mb-3">
              <Layers className="w-3.5 h-3.5" />
              <span>{categoryName}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {course.title}
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-3xl">
              {course.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600">
              <div className="flex items-center font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <UserIcon className="w-4 h-4 mr-1.5 text-slate-500" />
                <span>Giảng viên: <strong className="text-slate-700">{teacherName}</strong></span>
              </div>
              <div className="flex items-center font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <FileText className="w-4 h-4 mr-1.5 text-blue-500" />
                <span>{totalMaterialsCount} Bài học</span>
              </div>
              {canAccessContent && (
                <>
                  <div className="flex items-center font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                    <Award className="w-4 h-4 mr-1.5 text-blue-500" />
                    <span>{assignments.length} Bài tập</span>
                  </div>
                  <div className="flex items-center font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                    <HelpCircle className="w-4 h-4 mr-1.5 text-blue-500" />
                    <span>{quizzes.length} Quiz</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Khối hiển thị Tiến độ & Hoàn thành khóa học cho Học viên đã ghi danh */}
          {isEnrolled && progress && (
            <div className="w-full md:w-80 bg-slate-50/80 rounded-2xl border border-slate-200/80 p-4 sm:p-5 shrink-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Tiến độ khóa học
                </span>
                {progress.status === 'completed' ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <Trophy className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                    Đã hoàn thành 100%
                  </span>
                ) : (
                  <span className="text-sm font-black text-blue-600">
                    {progress.progressPercent}%
                  </span>
                )}
              </div>

              <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden mb-3">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    progress.status === 'completed'
                      ? 'bg-emerald-500'
                      : 'bg-blue-600'
                  }`}
                  style={{ width: `${progress.progressPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
                <span>
                  Bài học: <strong>{progress.completedMaterialsCount}/{progress.totalMaterialsCount}</strong>
                </span>
                <span>
                  Bài tập đạt: <strong>{progress.passedAssignmentsCount}/{progress.totalAssignmentsCount}</strong>
                </span>
              </div>

              {progress.averageScore10 !== null && (
                <div className="mt-3 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">Điểm TB hiện tại:</span>
                  <span className="font-bold text-slate-900">
                    {progress.averageScore10}/10{' '}
                    <span className="text-blue-600">
                      ({progress.gpa4?.toFixed(1)}/4.0 · {progress.letterGrade})
                    </span>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* GATING: HỌC VIÊN CHƯA GHI DANH HOẶC ĐANG CHỜ DUYỆT -> HIỂN THỊ TRẠNG THÁI + SYLLABUS PREVIEW */}
      {!canAccessContent ? (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-10 sm:p-12 text-center shadow-sm">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner ${
                isPendingApproval
                  ? 'bg-amber-50 text-amber-600 border border-amber-200'
                  : 'bg-blue-50 text-blue-600'
              }`}
            >
              {isPendingApproval ? <Clock className="w-8 h-8" /> : <Lock className="w-8 h-8" />}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {isPendingApproval
                ? 'Yêu cầu đăng ký đang chờ Admin phê duyệt'
                : 'Đăng ký khóa học để mở khóa toàn bộ nội dung'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
              {isPendingApproval
                ? 'Bạn đã gửi yêu cầu ghi danh vào khóa học này. Sau khi Quản trị viên (Admin) phê duyệt, toàn bộ bài học, bài tập và Quiz sẽ tự động mở khóa.'
                : (
                  <>
                    Khóa học này hiện có <strong>{totalMaterialsCount} bài học</strong> cùng hệ thống bài tập, Quiz và theo dõi tiến độ tự động. Hãy gửi yêu cầu ghi danh để bắt đầu học!
                  </>
                )}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              {isPendingApproval ? (
                <span className="inline-flex items-center px-5 py-2.5 rounded-xl text-sm font-bold text-amber-700 bg-amber-50 border border-amber-200">
                  <Clock className="w-4 h-4 mr-2" />
                  Đang chờ Admin duyệt
                </span>
              ) : (
                <button
                  onClick={handleEnrollHere}
                  disabled={isEnrolling}
                  className="inline-flex items-center px-6 py-3 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition disabled:opacity-60"
                >
                  {isEnrolling ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Đang gửi yêu cầu...
                    </>
                  ) : (
                    'Đăng ký học ngay'
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Syllabus Preview */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center">
                  <BookOpen className="w-4 h-4 mr-2 text-blue-600" />
                  Đề cương &amp; Mục lục bài học (Syllabus Preview)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Xem trước cấu trúc khóa học trước khi đăng ký. Nội dung chi tiết sẽ mở ngay sau khi ghi danh.
                </p>
              </div>
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
                {materials.length} bài học
              </span>
            </div>

            {materials.length === 0 ? (
              <p className="text-sm text-slate-600 italic">
                Giảng viên chưa cập nhật danh sách bài học cho khóa học này.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {materials.map((m, idx) => (
                  <div
                    key={m._id || idx}
                    className="py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {m.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {m.type === 'video_link'
                            ? 'Video bài giảng'
                            : m.type === 'pdf'
                            ? 'Tài liệu PDF'
                            : 'Bài đọc'}
                        </p>
                      </div>
                    </div>
                    <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Canvas-style Inner Course Navigation Sidebar */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/90 p-3 shadow-sm lg:sticky lg:top-8">
            <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Menu khóa học
            </p>
            <nav className="mt-1 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'home'
                    ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <HomeIcon className="w-4 h-4 shrink-0" />
                <span>Home (Tổng quan)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('materials')}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'materials'
                    ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center space-x-2.5">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Bài học</span>
                </span>
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {materials.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('assignments')}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'assignments'
                    ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center space-x-2.5">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>Assignments</span>
                </span>
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {assignments.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('quizzes')}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'quizzes'
                    ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center space-x-2.5">
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  <span>Quizzes</span>
                </span>
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {quizzes.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('grades')}
                className={`flex items-center space-x-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'grades'
                    ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>Grades (Bảng điểm)</span>
              </button>
            </nav>
          </aside>

          {/* Main Course Tab Content */}
          <div className="lg:col-span-9 min-w-0">

      {/* TAB HOME: TỔNG QUAN KHÓA HỌC */}
      {activeTab === 'home' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm space-y-6 animate-fadeIn">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Chào mừng đến với khóa học {course.title}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {course.description}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('materials')}
              className="p-4 rounded-2xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/40 text-left transition"
            >
              <BookOpen className="w-5 h-5 text-blue-600 mb-2" />
              <p className="text-sm font-bold text-slate-900">Bài học ({materials.length})</p>
              <p className="text-xs text-slate-600 mt-0.5">Xem video, PDF và tài liệu đọc</p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('assignments')}
              className="p-4 rounded-2xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/40 text-left transition"
            >
              <Award className="w-5 h-5 text-blue-600 mb-2" />
              <p className="text-sm font-bold text-slate-900">Bài tập ({assignments.length})</p>
              <p className="text-xs text-slate-600 mt-0.5">Nộp bài tự luận &amp; xem nhận xét</p>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('grades')}
              className="p-4 rounded-2xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/40 text-left transition"
            >
              <BarChart3 className="w-5 h-5 text-emerald-600 mb-2" />
              <p className="text-sm font-bold text-slate-900">Bảng điểm (Grades)</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {progress && progress.averageScore10 !== null
                  ? `TB: ${progress.averageScore10}/10 (${progress.letterGrade})`
                  : 'Theo dõi kết quả học tập'}
              </p>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: NỘI DUNG BÀI HỌC (MATERIALS) */}
      {activeTab === 'materials' && (
        <div className="animate-fadeIn">
          {materials.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto text-blue-500 mb-4">
                <BookOpen className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Chưa có bài học nào</h3>
              <p className="mt-1 text-sm text-slate-600">
                Giảng viên đang biên soạn nội dung và tài liệu cho khóa học này. Hãy quay lại sau nhé!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* CỘT TRÁI: KHU VỰC HIỂN THỊ NỘI DUNG BÀI HỌC ĐANG CHỌN (8 cols) */}
              <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
                {selectedMaterial ? (
                  <div>
                    {/* Header bài học đang xem */}
                    <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100">
                      <div>
                        <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
                          Bài học {selectedMaterialIndex + 1} / {materials.length}
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                          {selectedMaterial.title}
                        </h2>
                      </div>

                      {/* Badge loại bài học */}
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                        {selectedMaterial.type === 'video_link' && (
                          <>
                            <Video className="w-3.5 h-3.5 mr-1 text-rose-500" />
                            Video
                          </>
                        )}
                        {selectedMaterial.type === 'pdf' && (
                          <>
                            <FileText className="w-3.5 h-3.5 mr-1 text-blue-500" />
                            Tài liệu PDF
                          </>
                        )}
                        {selectedMaterial.type === 'reading' && (
                          <>
                            <BookOpen className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                            Bài đọc
                          </>
                        )}
                      </span>
                    </div>

                    {/* VÙNG HIỂN THỊ CHI TIẾT THEO TYPE */}
                    {/* 1. Nếu là video_link */}
                    {selectedMaterial.type === 'video_link' && (
                      <div>
                        {(() => {
                          const embedUrl = getYouTubeEmbedUrl(selectedMaterial.contentUrl);
                          return embedUrl ? (
                            <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg bg-black">
                              <iframe
                                src={embedUrl}
                                title={selectedMaterial.title}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : selectedMaterial.contentUrl ? (
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
                              <Video className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                              <p className="text-sm font-semibold text-slate-700">Video liên kết ngoài</p>
                              <a
                                href={selectedMaterial.contentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-4 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition"
                              >
                                <span>Mở xem video</span>
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                          ) : (
                            <p className="text-sm text-slate-600 italic">Chưa có liên kết video cho bài học này.</p>
                          );
                        })()}

                        {selectedMaterial.body && (
                          <div className="mt-6 pt-6 border-t border-slate-100">
                            <h4 className="text-sm font-bold text-slate-900 mb-2">Ghi chú bài giảng:</h4>
                            <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/70 p-4 rounded-xl border border-slate-100">
                              {selectedMaterial.body}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 2. Nếu là pdf */}
                    {selectedMaterial.type === 'pdf' && (
                      <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-8 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4 shadow-inner">
                          <FileText className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{selectedMaterial.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">Tài liệu học tập định dạng PDF</p>

                        {selectedMaterial.contentUrl ? (
                          <div className="mt-6 flex flex-wrap justify-center gap-3">
                            <a
                              href={selectedMaterial.contentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition"
                            >
                              <ExternalLink className="w-4 h-4" />
                              <span>Xem tài liệu PDF</span>
                            </a>

                            <a
                              href={selectedMaterial.contentUrl}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                            >
                              <Download className="w-4 h-4" />
                              <span>Tải về máy</span>
                            </a>
                          </div>
                        ) : (
                          <p className="mt-4 text-xs text-slate-500 italic">Đường dẫn tệp PDF chưa được cấu hình.</p>
                        )}

                        {selectedMaterial.body && (
                          <div className="mt-6 text-left border-t border-slate-100 pt-6">
                            <h4 className="text-sm font-bold text-slate-900 mb-2">Hướng dẫn tham khảo tài liệu:</h4>
                            <p className="text-sm text-slate-600 whitespace-pre-line bg-white p-4 rounded-xl border border-slate-100">
                              {selectedMaterial.body}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. Nếu là reading */}
                    {selectedMaterial.type === 'reading' && (
                      <div className="bg-slate-50/60 rounded-2xl p-6 sm:p-8 border border-slate-200/80">
                        <div className="flex items-center space-x-2 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-4">
                          <BookOpen className="w-4 h-4" />
                          <span>Nội dung bài đọc chi tiết</span>
                        </div>
                        <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed whitespace-pre-line text-sm sm:text-base font-normal">
                          {selectedMaterial.body || selectedMaterial.contentUrl || 'Nội dung bài đọc đang được cập nhật...'}
                        </div>
                      </div>
                    )}

                    {/* Thanh điều hướng bài tiếp theo / bài trước */}
                    <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <button
                        disabled={selectedMaterialIndex === 0}
                        onClick={() => setSelectedMaterialIndex((prev) => Math.max(0, prev - 1))}
                        className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        ← Bài trước
                      </button>

                      <span className="text-xs text-slate-500 font-medium">
                        {selectedMaterialIndex + 1} / {materials.length}
                      </span>

                      <div className="flex items-center gap-2">
                        {isEnrolled && selectedMaterial._id && (
                          <button
                            type="button"
                            disabled={togglingMaterialId === String(selectedMaterial._id)}
                            onClick={() =>
                              handleToggleMaterial(
                                String(selectedMaterial._id),
                                !isSelectedMaterialCompleted
                              )
                            }
                            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition inline-flex items-center ${
                              isSelectedMaterialCompleted
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {isSelectedMaterialCompleted ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 mr-1.5 text-emerald-600" />
                                Đã hoàn thành
                              </>
                            ) : (
                              <>
                                <Circle className="w-4 h-4 mr-1.5 text-slate-500" />
                                Đánh dấu xong
                              </>
                            )}
                          </button>
                        )}

                        <button
                          disabled={
                            (!isEnrolled && selectedMaterialIndex === materials.length - 1) ||
                            (isEnrolled &&
                              selectedMaterialIndex === materials.length - 1 &&
                              isSelectedMaterialCompleted) ||
                            Boolean(
                              selectedMaterial._id &&
                                togglingMaterialId === String(selectedMaterial._id)
                            )
                          }
                          onClick={async () => {
                            if (isEnrolled && selectedMaterial._id && !isSelectedMaterialCompleted) {
                              await handleToggleMaterial(String(selectedMaterial._id), true);
                            }
                            if (selectedMaterialIndex < materials.length - 1) {
                              setSelectedMaterialIndex((prev) =>
                                Math.min(materials.length - 1, prev + 1)
                              );
                            }
                          }}
                          className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition"
                        >
                          {isEnrolled && !isSelectedMaterialCompleted
                            ? selectedMaterialIndex === materials.length - 1
                              ? 'Hoàn thành bài cuối ✓'
                              : 'Hoàn thành & Tiếp tục →'
                            : 'Bài tiếp theo →'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-slate-600 py-12">Chọn một bài học từ danh sách bên phải để bắt đầu.</p>
                )}
              </div>

              {/* CỘT PHẢI: DANH SÁCH DANH MỤC BÀI HỌC (4 cols) */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sticky top-24">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-900 text-base">Danh sách bài học</h3>
                  <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                    {isEnrolled
                      ? `${completedMaterialIds.size}/${materials.length} xong`
                      : `${materials.length} bài`}
                  </span>
                </div>

                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {materials.map((m, idx) => {
                    const isSelected = selectedMaterialIndex === idx;
                    const matId = m._id ? String(m._id) : '';
                    const isCompleted = Boolean(matId && completedMaterialIds.has(matId));
                    const isToggling = Boolean(matId && togglingMaterialId === matId);

                    return (
                      <div
                        key={matId || idx}
                        onClick={() => setSelectedMaterialIndex(idx)}
                        className={`w-full text-left p-3.5 rounded-2xl flex items-center space-x-3 transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 border border-blue-200 text-blue-900 shadow-sm'
                            : isCompleted
                            ? 'bg-emerald-50/40 hover:bg-emerald-50 text-slate-700 border border-emerald-100'
                            : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                        }`}
                      >
                        {isEnrolled && matId ? (
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleMaterial(matId, !isCompleted);
                            }}
                            title={isCompleted ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu đã hoàn thành'}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 transition ${
                              isCompleted
                                ? 'bg-emerald-500 text-white shadow-sm'
                                : isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-blue-100 hover:text-blue-600'
                            }`}
                          >
                            {isToggling ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : isCompleted ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : (
                              <span className="text-xs font-bold">{idx + 1}</span>
                            )}
                          </button>
                        ) : (
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                              isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate leading-tight">{m.title}</p>
                          <div className="flex items-center space-x-1.5 mt-1 text-[11px] text-slate-500 capitalize">
                            {m.type === 'video_link' && <Video className="w-3 h-3 text-rose-500" />}
                            {m.type === 'pdf' && <FileText className="w-3 h-3 text-blue-500" />}
                            {m.type === 'reading' && <BookOpen className="w-3 h-3 text-emerald-500" />}
                            <span>{m.type === 'video_link' ? 'Video bài giảng' : m.type === 'pdf' ? 'Tài liệu PDF' : 'Bài đọc'}</span>
                          </div>
                        </div>

                        {isSelected && <PlayCircle className="w-4 h-4 text-blue-600 flex-shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BÀI TẬP (ASSIGNMENTS) */}
      {activeTab === 'assignments' && (
        <div className="animate-fadeIn">
          {assignments.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto text-amber-500 mb-4 shadow-inner">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Chưa có bài tập nào</h3>
              <p className="mt-1 text-sm text-slate-600">
                Hiện tại khóa học này chưa có bài tập được giao. Bạn hãy ôn luyện các tài liệu bài học nhé!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-slate-600">
                  Tổng số {assignments.length} bài tập cần thực hiện
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {assignments.map((asm) => {
                  const submission = submissionMap[asm._id];
                  const hasSubmitted = !!submission;
                  const isGraded = submission && typeof submission.grade === 'number';
                  const dueDate = asm.dueDate ? new Date(asm.dueDate) : null;
                  const isOverdue = dueDate ? dueDate.getTime() < currentTime : false;
                  const passingScore = getEffectivePassingScore(asm.maxScore, asm.passingScore);
                  const passed = isGraded
                    ? isAssignmentPassed(submission.grade, asm.maxScore, asm.passingScore)
                    : false;
                  const scale4 = isGraded
                    ? convertScale10ToScale4(convertToScale10(submission.grade!, asm.maxScore))
                    : null;
                  const isLateSubmission = Boolean(
                    submission?.isLate ||
                      (submission && dueDate && new Date(submission.submittedAt) > dueDate)
                  );

                  return (
                    <div
                      key={asm._id}
                      onClick={() => navigate(`/assignments/${asm._id}`)}
                      className="group bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 p-6 flex flex-col justify-between hover:shadow-md transition-all duration-200 cursor-pointer relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                          {asm.title}
                        </h3>

                        {/* Huy hiệu trạng thái nộp bài */}
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {isLateSubmission && (
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                              Trễ
                            </span>
                          )}
                          {hasSubmitted ? (
                            isGraded ? (
                              passed ? (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                  Đạt: {submission.grade}/{asm.maxScore} ({scale4?.gpa4.toFixed(1)} · {scale4?.letterGrade})
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200">
                                  <AlertCircle className="w-3.5 h-3.5 mr-1" />
                                  Không đạt: {submission.grade}/{asm.maxScore} ({scale4?.gpa4.toFixed(1)} · {scale4?.letterGrade})
                                </span>
                              )
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <Clock className="w-3.5 h-3.5 mr-1" />
                                Đã nộp bài
                              </span>
                            )
                          ) : (
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                                isOverdue
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              <AlertCircle className="w-3.5 h-3.5 mr-1" />
                              {isOverdue ? 'Quá hạn nộp' : 'Chưa nộp'}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-slate-600 line-clamp-2 mb-4">
                        {asm.instructions || 'Không có hướng dẫn cụ thể cho bài tập này.'}
                      </p>

                      <div className="mb-4 text-xs font-medium text-slate-600">
                        Điểm đạt tối thiểu: <strong className="text-slate-700">{passingScore}/{asm.maxScore}</strong>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1 text-slate-500" />
                          <span>
                            Hạn nộp:{' '}
                            <strong className="text-slate-700">
                              {dueDate ? dueDate.toLocaleString('vi-VN') : 'Không giới hạn'}
                            </strong>
                          </span>
                        </div>

                        <div className="flex items-center font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
                          <span>{hasSubmitted ? (isGraded && !passed ? 'Nộp lại' : 'Xem bài nộp') : 'Làm bài'}</span>
                          <ChevronRight className="w-4 h-4 ml-0.5" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: QUIZ (TRẮC NGHIỆM) */}
      {activeTab === 'quizzes' && (
        <div className="animate-fadeIn">
          {quizzes.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto text-blue-500 mb-4 shadow-inner">
                <HelpCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Chưa có bài Quiz nào</h3>
              <p className="mt-1 text-sm text-slate-600">
                Giảng viên chưa mở bài kiểm tra trắc nghiệm nào cho khóa học này.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {quizzes.map((quiz) => {
                const passing = getEffectivePassingScore(
                  quiz.maxScore,
                  quiz.passingScore
                );
                const hasBest =
                  quiz.myBestScore !== undefined && quiz.myBestScore !== null;
                const passed = hasBest
                  ? isAssignmentPassed(
                      quiz.myBestScore!,
                      quiz.maxScore,
                      quiz.passingScore
                    )
                  : false;
                const isExpired = quiz.dueDate
                  ? new Date(quiz.dueDate).getTime() < currentTime
                  : false;

                return (
                  <div
                    key={quiz._id}
                    onClick={() => navigate(`/quizzes/${quiz._id}`)}
                    className="group bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 p-6 flex flex-col justify-between hover:shadow-md transition-all duration-200 cursor-pointer"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                          {quiz.title}
                        </h3>
                        {hasBest ? (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border shrink-0 ${
                              passed
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {quiz.myBestScore}/{quiz.maxScore} ·{' '}
                            {passed ? 'Đạt' : 'Chưa đạt'}
                          </span>
                        ) : !quiz.isOpen ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                            Đã đóng
                          </span>
                        ) : isExpired ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
                            Hết hạn
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                            Sẵn sàng
                          </span>
                        )}
                      </div>

                      {quiz.description && (
                        <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                          {quiz.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3 text-xs text-slate-600 mb-4">
                        <span>
                          <strong>{quiz.questionsCount ?? quiz.questions?.length ?? 0}</strong> câu hỏi
                        </span>
                        <span>·</span>
                        <span>
                          {quiz.timeLimitMinutes
                            ? `${quiz.timeLimitMinutes} phút`
                            : 'Không giới hạn giờ'}
                        </span>
                        <span>·</span>
                        <span>
                          Lượt: {quiz.myAttemptsCount || 0}/{quiz.maxAttempts}
                        </span>
                        <span>·</span>
                        <span>Đạt ≥ {passing}/{quiz.maxScore}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                      <span className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1 text-slate-500" />
                        {quiz.dueDate
                          ? `Hạn: ${new Date(quiz.dueDate).toLocaleString('vi-VN')}`
                          : 'Không giới hạn hạn nộp'}
                      </span>
                      <span className="flex items-center font-bold text-blue-600 group-hover:translate-x-1 transition-transform">
                        {hasBest ? 'Xem / Làm lại' : 'Làm Quiz'}
                        <ChevronRight className="w-4 h-4 ml-0.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
      {/* TAB 4: GRADES (BẢNG ĐIỂM MÔN HỌC) */}
      {activeTab === 'grades' && (
        <CourseGradesView
          assignments={assignments}
          quizzes={quizzes}
          submissionMap={submissionMap}
          progress={progress || null}
          onOpenAssignment={(asmId) => navigate(`/assignments/${asmId}`)}
          onOpenQuiz={(quizId) => navigate(`/quizzes/${quizId}`)}
        />
      )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseDetail;
