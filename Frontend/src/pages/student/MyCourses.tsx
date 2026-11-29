import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/useAuth';
import type { Enrollment, Course } from '../../types';
import {
  BookOpen,
  Compass,
  ArrowRight,
  User as UserIcon,
  Loader2,
  Calendar,
  FileText,
  AlertCircle,
  GraduationCap,
  Search,
  Trophy,
  Clock,
} from 'lucide-react';

export const MyCourses: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [filterSearch, setFilterSearch] = useState<string>('');

  useEffect(() => {
    let isMounted = true;

    const fetchMyCourses = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await studentApi.getMyEnrolledCourses();
        if (isMounted) {
          setEnrollments(data);
        }
      } catch (err) {
        console.error('Lỗi khi nạp danh sách khóa học của tôi:', err);
        if (isMounted) {
          setErrorMessage('Không thể tải danh sách khóa học đã đăng ký. Vui lòng thử lại sau!');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchMyCourses();

    return () => {
      isMounted = false;
    };
  }, []);

  const approvedEnrollments = enrollments.filter(
    (e) => e.approvalStatus !== 'pending'
  );
  const pendingEnrollments = enrollments.filter(
    (e) => e.approvalStatus === 'pending'
  );

  // Lọc các khóa học đã được duyệt theo từ khóa tìm kiếm nhanh
  const filteredEnrollments = approvedEnrollments.filter((enrollment) => {
    const course = typeof enrollment.course === 'object' ? (enrollment.course as Course) : null;
    if (!course) return false;
    const q = filterSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      course.title.toLowerCase().includes(q) ||
      course.description.toLowerCase().includes(q)
    );
  });

  // Tính tổng số bài giảng và số khóa đã hoàn thành
  const totalMaterials = approvedEnrollments.reduce((sum, item) => {
    const course = typeof item.course === 'object' ? (item.course as Course) : null;
    return sum + (course?.materials?.length || 0);
  }, 0);

  const completedCoursesCount = approvedEnrollments.filter(
    (item) => (item.progress?.status || item.status) === 'completed'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Header khu vực cá nhân */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 text-blue-600 text-xs font-bold uppercase tracking-wider mb-1">
            <GraduationCap className="w-4 h-4" />
            <span>Khu vực học tập cá nhân</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Khóa học của tôi
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Xin chào <span className="font-semibold text-slate-900">{user?.name}</span>, hãy tiếp tục hành trình nâng cao kiến thức của bạn hôm nay!
          </p>
        </div>

        <Link
          to="/courses"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition"
        >
          <Compass className="w-4 h-4 mr-2" />
          Khám phá thêm khóa học
        </Link>
      </div>

      {/* Thẻ thống kê nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Đang theo học</p>
            <p className="text-2xl font-black text-slate-900">
              {isLoading ? '...' : `${approvedEnrollments.length} Khóa học`}
            </p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tài liệu học tập</p>
            <p className="text-2xl font-black text-slate-900">
              {isLoading ? '...' : `${totalMaterials} Bài học`}
            </p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Đã hoàn thành</p>
            <p className="text-2xl font-black text-emerald-700">
              {isLoading ? '...' : `${completedCoursesCount} / ${approvedEnrollments.length}`}
            </p>
          </div>
        </div>
      </div>

      {/* Danh sách khóa học đang chờ Admin duyệt */}
      {!isLoading && pendingEnrollments.length > 0 && (
        <div className="mb-8 bg-amber-50/70 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-amber-900 flex items-center">
              <Clock className="w-4 h-4 mr-2 text-amber-600" />
              Đang chờ Admin phê duyệt ({pendingEnrollments.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingEnrollments.map((pe) => {
              const c = typeof pe.course === 'object' ? (pe.course as Course) : null;
              if (!c) return null;
              return (
                <div
                  key={pe._id}
                  onClick={() => navigate(`/courses/${c._id}`)}
                  className="bg-white rounded-xl border border-amber-200 p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-amber-300 transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{c.title}</p>
                    <p className="text-xs text-slate-500">Chờ Admin duyệt ghi danh</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                    Chờ duyệt
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lỗi thông báo */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <span className="text-sm font-medium">{errorMessage}</span>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="text-xs font-bold text-rose-700 underline ml-4 hover:opacity-80"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Danh sách khóa học đã đăng ký */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-200/80 shadow-sm">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
          <p className="mt-3 text-sm font-medium text-slate-600">Đang tải danh sách khóa học của bạn...</p>
        </div>
      ) : enrollments.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto text-blue-500 mb-4 shadow-inner">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Bạn chưa đăng ký khóa học nào</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Hàng chục khóa học chất lượng cao đang sẵn sàng. Hãy truy cập danh mục khóa học để lựa chọn lớp học phù hợp với định hướng của bạn.
          </p>
          <Link
            to="/courses"
            className="mt-6 inline-flex items-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition"
          >
            <Compass className="w-4 h-4 mr-2" />
            Khám phá danh mục khóa học ngay
          </Link>
        </div>
      ) : (
        <div>
          {/* Thanh tìm kiếm nhanh các khóa học đã ghi danh nếu có từ 3 khóa trở lên */}
          {enrollments.length > 2 && (
            <div className="mb-6 max-w-md">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Lọc trong các khóa học đã đăng ký..."
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                />
              </div>
            </div>
          )}

          {/* Grid các khóa học đã đăng ký */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEnrollments.map((enrollment) => {
              const course = typeof enrollment.course === 'object' ? (enrollment.course as Course) : null;
              if (!course) return null;

              const categoryName = typeof course.category === 'object' ? course.category?.name : 'Chung';
              const teacherName = typeof course.teacher === 'object' ? course.teacher?.name : 'Giảng viên';
              const enrolledDate = enrollment.enrolledAt
                ? new Date(enrollment.enrolledAt).toLocaleDateString('vi-VN')
                : 'Mới đây';
              const progress = enrollment.progress;
              const progressPercent = progress?.progressPercent ?? 0;
              const isCompleted = (progress?.status || enrollment.status) === 'completed';

              return (
                <div
                  key={enrollment._id}
                  onClick={() => navigate(`/courses/${course._id}`)}
                  className="group bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 p-6 flex flex-col justify-between hover:shadow-md transition-all duration-200 cursor-pointer relative overflow-hidden"
                >
                  <div
                    className={`absolute top-0 inset-x-0 h-1 opacity-90 ${
                      isCompleted
                        ? 'bg-gradient-to-r from-emerald-500 to-blue-500'
                        : 'bg-blue-600'
                    }`}
                  />

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100 truncate">
                        {categoryName}
                      </span>
                      {isCompleted ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                          <Trophy className="w-3 h-3 mr-1 text-emerald-600" />
                          Hoàn thành 100%
                        </span>
                      ) : (
                        <span className="flex items-center text-[11px] text-slate-500 font-medium shrink-0">
                          <Calendar className="w-3 h-3 mr-1" />
                          {enrolledDate}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                      {course.title}
                    </h3>

                    <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    {/* Thanh tiến độ học tập */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold text-slate-600">
                          {progress
                            ? `${progress.completedMaterialsCount}/${progress.totalMaterialsCount} bài học · ${progress.passedAssignmentsCount}/${progress.totalAssignmentsCount} bài tập`
                            : `${course.materials?.length || 0} bài học`}
                        </span>
                        <span
                          className={`font-black ${
                            isCompleted ? 'text-emerald-600' : 'text-blue-600'
                          }`}
                        >
                          {progressPercent}%
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isCompleted ? 'bg-emerald-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      {progress && progress.averageScore10 !== null && (
                        <p className="mt-1.5 text-[11px] font-semibold text-slate-600">
                          Điểm TB: <span className="text-slate-900">{progress.averageScore10}/10</span>{' '}
                          <span className="text-blue-600">
                            ({progress.gpa4?.toFixed(1)}/4.0 · {progress.letterGrade})
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
                      <div className="flex items-center font-medium">
                        <UserIcon className="w-3.5 h-3.5 mr-1 text-slate-500" />
                        <span className="truncate max-w-[130px]">{teacherName}</span>
                      </div>
                      <div className="flex items-center font-semibold text-blue-600">
                        <FileText className="w-3.5 h-3.5 mr-1" />
                        <span>{course.materials?.length || 0} bài học</span>
                      </div>
                    </div>

                    <div
                      className={`w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition shadow-md ${
                        isCompleted
                          ? 'bg-emerald-600 group-hover:bg-emerald-700 shadow-emerald-200'
                          : 'bg-blue-600 group-hover:bg-blue-700 shadow-sm'
                      }`}
                    >
                      <span>{isCompleted ? 'Xem lại khóa học' : 'Tiếp tục học'}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default MyCourses;
