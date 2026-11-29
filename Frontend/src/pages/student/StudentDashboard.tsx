import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { studentApi } from '../../api/studentApi';
import type {
  Course,
  StudentOverviewPayload,
  StudentOverviewTaskItem,
} from '../../types';
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Trophy,
  FileText,
  HelpCircle,
  Loader2,
  Calendar as CalendarIcon,
  Award,
} from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<StudentOverviewPayload | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentTime] = useState<number>(() => Date.now());

  const loadOverview = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await studentApi.getStudentOverview();
      setOverview(data);
    } catch {
      setErrorMsg('Không thể tải dữ liệu Dashboard. Vui lòng thử lại sau!');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const enrollments = overview?.enrollments || [];
  const pendingEnrollments = overview?.pendingEnrollments || [];
  const todoItems = overview?.todoItems || [];
  const recentGrades = overview?.recentGrades || [];

  const completedCoursesCount = enrollments.filter(
    (e) => (e.progress?.status || e.status) === 'completed'
  ).length;

  const getTaskUrl = (item: { id: string; kind: 'assignment' | 'quiz' }) =>
    item.kind === 'quiz' ? `/quizzes/${item.id}` : `/assignments/${item.id}`;

  const renderDueBadge = (item: StudentOverviewTaskItem) => {
    if (!item.dueDate) {
      return (
        <span className="text-[11px] font-semibold text-slate-600">
          Không giới hạn hạn
        </span>
      );
    }
    const diffMs = new Date(item.dueDate).getTime() - currentTime;
    if (diffMs < 0) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
          Quá hạn
        </span>
      );
    }
    if (diffMs <= 24 * 60 * 60 * 1000) {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
          Hạn trong 24h
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
        Sắp tới
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Đang tải Dashboard học tập...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
            <LayoutDashboard className="w-4 h-4" />
            <span>Bảng điều khiển Học viên</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Dashboard Học tập
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Xin chào <strong className="text-slate-900">{user?.name}</strong>, theo dõi tiến độ khóa học và các bài tập sắp đến hạn tại đây.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/calendar"
            className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-sm transition"
          >
            <CalendarIcon className="w-4 h-4 mr-2 text-blue-600" />
            Xem Lịch học
          </Link>
          <Link
            to="/courses"
            className="inline-flex items-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition"
          >
            <Compass className="w-4 h-4 mr-2" />
            Khám phá khóa học
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
          <span className="text-sm font-medium flex items-center">
            <AlertCircle className="w-5 h-5 mr-2 text-rose-600" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={loadOverview}
            className="text-xs font-bold underline"
          >
            Thử lại
          </button>
        </div>
      )}

      {pendingEnrollments.length > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50/80 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <p className="text-sm font-medium text-amber-900">
              Bạn có <strong>{pendingEnrollments.length}</strong> khóa học đang chờ Quản trị viên (Admin) phê duyệt ghi danh.
            </p>
          </div>
          <Link
            to="/my-courses"
            className="text-xs font-bold text-amber-800 hover:underline shrink-0"
          >
            Xem chi tiết →
          </Link>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Khóa học đang theo
            </p>
            <p className="text-2xl font-black text-slate-900">
              {enrollments.length} Môn
            </p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Việc cần làm (To-Do)
            </p>
            <p className="text-2xl font-black text-amber-700">
              {todoItems.length} Bài
            </p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Đã hoàn thành
            </p>
            <p className="text-2xl font-black text-emerald-700">
              {completedCoursesCount} / {enrollments.length}
            </p>
          </div>
        </div>
      </div>

      {/* Main 2-column Canvas Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Courses Grid */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900">
              Khóa học của tôi
            </h2>
            <Link
              to="/my-courses"
              className="text-xs font-bold text-blue-600 hover:underline flex items-center"
            >
              Xem tất cả <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          {enrollments.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center shadow-sm">
              <BookOpen className="w-12 h-12 text-blue-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">
                Bạn chưa đăng ký khóa học nào
              </h3>
              <p className="text-sm text-slate-600 mt-1 mb-5">
                Hãy khám phá danh mục khóa học để bắt đầu lộ trình học tập.
              </p>
              <Link
                to="/courses"
                className="inline-flex items-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition"
              >
                Khám phá ngay
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {enrollments.map((enrollment) => {
                const course =
                  typeof enrollment.course === 'object'
                    ? (enrollment.course as Course)
                    : null;
                if (!course) return null;

                const categoryName =
                  typeof course.category === 'object'
                    ? course.category?.name
                    : 'Chung';
                const progress = enrollment.progress;
                const progressPercent = progress?.progressPercent ?? 0;
                const isCompleted =
                  (progress?.status || enrollment.status) === 'completed';

                return (
                  <div
                    key={enrollment._id}
                    onClick={() => navigate(`/courses/${course._id}`)}
                    className="group bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between relative overflow-hidden"
                  >
                    <div
                      className={`absolute top-0 inset-x-0 h-1.5 ${
                        isCompleted ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                    />
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2 pt-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-100 truncate">
                          {categoryName}
                        </span>
                        <span
                          className={`text-xs font-black ${
                            isCompleted ? 'text-emerald-600' : 'text-blue-600'
                          }`}
                        >
                          {progressPercent}%
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition line-clamp-1">
                        {course.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                        {course.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-2">
                        <div
                          className={`h-full rounded-full ${
                            isCompleted ? 'bg-emerald-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-600 font-medium">
                        <span>
                          {progress
                            ? `${progress.completedMaterialsCount}/${progress.totalMaterialsCount} bài · ${progress.passedAssignmentsCount}/${progress.totalAssignmentsCount} BT/Quiz`
                            : 'Đang cập nhật'}
                        </span>
                        {progress && progress.averageScore10 !== null && (
                          <span className="font-bold text-slate-700">
                            {progress.averageScore10}/10 ({progress.letterGrade})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: To-Do List & Recent Grades */}
        <div className="lg:col-span-4 space-y-6">
          {/* To-Do Widget */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center">
                <Clock className="w-4 h-4 mr-2 text-amber-600" />
                Việc cần làm (To-Do)
              </h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {todoItems.length}
              </span>
            </div>

            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {todoItems.length === 0 ? (
                <div className="p-6 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">
                    Tuyệt vời! Bạn đã hoàn thành hết các bài cần làm.
                  </p>
                </div>
              ) : (
                todoItems.slice(0, 8).map((item) => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    onClick={() => navigate(getTaskUrl(item))}
                    className="w-full text-left p-4 hover:bg-blue-50/40 transition flex items-start space-x-3"
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        item.kind === 'quiz'
                          ? 'bg-blue-50 text-blue-600'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {item.kind === 'quiz' ? (
                        <HelpCircle className="w-4 h-4" />
                      ) : (
                        <FileText className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-[11px] font-bold uppercase text-slate-500">
                          {item.kind === 'quiz' ? 'Quiz' : 'Bài tập'}
                        </span>
                        {renderDueBadge(item)}
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {item.courseTitle}
                      </p>
                      {item.dueDate && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          Hạn: {new Date(item.dueDate).toLocaleString('vi-VN')}
                        </p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Recent Feedback / Grades Widget */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center">
                <Award className="w-4 h-4 mr-2 text-blue-600" />
                Điểm mới chấm gần đây
              </h3>
            </div>

            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {recentGrades.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-600">
                  Chưa có bài tập hoặc Quiz nào được chấm điểm gần đây.
                </div>
              ) : (
                recentGrades.map((g, idx) => (
                  <button
                    key={`${g.kind}-${g.id}-${idx}`}
                    type="button"
                    onClick={() => navigate(getTaskUrl(g))}
                    className="w-full text-left p-4 hover:bg-slate-50 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {g.title}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {g.courseTitle}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-black shrink-0 border ${
                        g.passed
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {g.score}/{g.maxScore}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
