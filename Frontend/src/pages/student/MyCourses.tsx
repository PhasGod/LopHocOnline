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
  Sparkles,
  Search,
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

  // Lọc các khóa học theo từ khóa tìm kiếm nhanh
  const filteredEnrollments = enrollments.filter((enrollment) => {
    const course = typeof enrollment.course === 'object' ? (enrollment.course as Course) : null;
    if (!course) return false;
    const q = filterSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      course.title.toLowerCase().includes(q) ||
      course.description.toLowerCase().includes(q)
    );
  });

  // Tính tổng số bài giảng của các khóa học đang theo học
  const totalMaterials = enrollments.reduce((sum, item) => {
    const course = typeof item.course === 'object' ? (item.course as Course) : null;
    return sum + (course?.materials?.length || 0);
  }, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Header khu vực cá nhân */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <GraduationCap className="w-4 h-4" />
            <span>Khu vực học tập cá nhân</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Khóa học của tôi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Xin chào <span className="font-semibold text-slate-800">{user?.name}</span>, hãy tiếp tục hành trình nâng cao kiến thức của bạn hôm nay!
          </p>
        </div>

        <Link
          to="/courses"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
        >
          <Compass className="w-4 h-4 mr-2" />
          Khám phá thêm khóa học
        </Link>
      </div>

      {/* Thẻ thống kê nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Đang theo học</p>
            <p className="text-2xl font-black text-slate-800">
              {isLoading ? '...' : `${enrollments.length} Khóa học`}
            </p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shadow-inner">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tài liệu học tập</p>
            <p className="text-2xl font-black text-slate-800">
              {isLoading ? '...' : `${totalMaterials} Bài học`}
            </p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Trạng thái tài khoản</p>
            <p className="text-lg font-bold text-emerald-700">Đang hoạt động</p>
          </div>
        </div>
      </div>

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
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <p className="mt-3 text-sm font-medium text-slate-500">Đang tải danh sách khóa học của bạn...</p>
        </div>
      ) : enrollments.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mx-auto text-indigo-500 mb-4 shadow-inner">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Bạn chưa đăng ký khóa học nào</h3>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">
            Hàng chục khóa học chất lượng cao đang sẵn sàng. Hãy truy cập danh mục khóa học để lựa chọn lớp học phù hợp với định hướng của bạn.
          </p>
          <Link
            to="/courses"
            className="mt-6 inline-flex items-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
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
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Lọc trong các khóa học đã đăng ký..."
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm"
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

              return (
                <div
                  key={enrollment._id}
                  onClick={() => navigate(`/courses/${course._id}`)}
                  className="group bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 p-6 flex flex-col justify-between hover:shadow-xl hover:shadow-indigo-50/70 transition-all duration-200 cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 to-violet-600 opacity-90" />

                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {categoryName}
                      </span>
                      <span className="flex items-center text-[11px] text-slate-400 font-medium">
                        <Calendar className="w-3 h-3 mr-1" />
                        Ghi danh: {enrolledDate}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition-colors line-clamp-2">
                      {course.title}
                    </h3>

                    <p className="mt-2 text-sm text-slate-500 line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
                      <div className="flex items-center font-medium">
                        <UserIcon className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        <span className="truncate max-w-[130px]">{teacherName}</span>
                      </div>
                      <div className="flex items-center font-semibold text-indigo-600">
                        <FileText className="w-3.5 h-3.5 mr-1" />
                        <span>{course.materials?.length || 0} bài học</span>
                      </div>
                    </div>

                    <div className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 group-hover:bg-indigo-700 transition shadow-md shadow-indigo-200">
                      <span>Tiếp tục học</span>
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
