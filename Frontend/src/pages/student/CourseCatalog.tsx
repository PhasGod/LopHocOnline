import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/useAuth';
import type {
  Course,
  Category,
  Enrollment,
  EnrollmentApprovalStatus,
} from '../../types';
import {
  BookOpen,
  Search,
  User as UserIcon,
  Loader2,
  CheckCircle2,
  Filter,
  Sparkles,
  ArrowRight,
  AlertCircle,
  FileText,
  Compass,
  Clock,
} from 'lucide-react';

export const CourseCatalog: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [enrollmentStatusMap, setEnrollmentStatusMap] = useState<
    Record<string, EnrollmentApprovalStatus>
  >({});

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 1. Tải danh mục và khóa học khi khởi tạo
  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      setIsLoading(true);
      try {
        const [courseList, categoryList] = await Promise.all([
          studentApi.getCourses(),
          studentApi.getCategories(),
        ]);

        if (isMounted) {
          setCourses(courseList);
          setCategories(categoryList);
        }

        // Nếu người dùng là student đã đăng nhập, tải danh sách đã ghi danh
        if (isAuthenticated && user?.role === 'student') {
          try {
            const myEnrollments = await studentApi.getMyEnrolledCourses();
            if (isMounted) {
              const statusMap: Record<string, EnrollmentApprovalStatus> = {};
              myEnrollments.forEach((e: Enrollment) => {
                const cId = typeof e.course === 'object' ? e.course?._id : e.course;
                if (cId) {
                  statusMap[cId] = e.approvalStatus || 'approved';
                }
              });
              setEnrollmentStatusMap(statusMap);
            }
          } catch (e) {
            console.warn('Không thể nạp danh sách khóa học đã ghi danh:', e);
          }
        }
      } catch (err) {
        console.error('Lỗi khi nạp dữ liệu khóa học:', err);
        if (isMounted) {
          setFeedbackMessage({
            type: 'error',
            text: 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau!',
          });
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user]);

  // Tự động ẩn thông báo phản hồi sau 4 giây
  useEffect(() => {
    if (feedbackMessage) {
      const timer = setTimeout(() => {
        setFeedbackMessage(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [feedbackMessage]);

  // 2. Lọc danh sách khóa học theo Từ khóa và Danh mục đã chọn
  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const matchesSearch =
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.description.toLowerCase().includes(searchTerm.toLowerCase());

      const courseCatId =
        typeof course.category === 'object' ? course.category?._id : course.category;
      const matchesCategory =
        selectedCategory === 'all' || courseCatId === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [courses, searchTerm, selectedCategory]);

  // 3. Xử lý ghi danh khóa học (Enroll)
  const handleEnroll = async (courseId: string, courseTitle: string) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (user?.role !== 'student') {
      setFeedbackMessage({
        type: 'error',
        text: 'Chỉ tài khoản học viên (Student) mới có thể đăng ký học!',
      });
      return;
    }

    setEnrollingId(courseId);
    try {
      await studentApi.enrollCourse(courseId);
      setEnrollmentStatusMap((prev) => ({ ...prev, [courseId]: 'pending' }));
      setFeedbackMessage({
        type: 'success',
        text: `Đã gửi yêu cầu đăng ký khóa học "${courseTitle}". Vui lòng chờ Admin phê duyệt!`,
      });
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { error?: string; message?: string } } };
      const serverMsg =
        errorObj.response?.data?.error ||
        errorObj.response?.data?.message ||
        'Ghi danh thất bại. Vui lòng thử lại sau!';

      if (serverMsg.includes('chờ Admin phê duyệt')) {
        setEnrollmentStatusMap((prev) => ({ ...prev, [courseId]: 'pending' }));
      } else if (serverMsg.includes('đã ghi danh')) {
        setEnrollmentStatusMap((prev) => ({ ...prev, [courseId]: 'approved' }));
      }

      setFeedbackMessage({
        type: 'error',
        text: serverMsg,
      });
    } finally {
      setEnrollingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Thông báo Feedback nổi (Success / Error) */}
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

      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-blue-900 to-blue-800 p-8 sm:p-10 text-white mb-8 shadow-sm">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur text-xs font-semibold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Học trực tuyến không giới hạn</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Khám phá danh mục khóa học
          </h1>
          <p className="mt-2 text-sm sm:text-base text-blue-100 leading-relaxed">
            Nâng cao kiến thức và kỹ năng thực tế với hệ thống bài giảng tài liệu, video và bài tập tương tác chuẩn mực.
          </p>
        </div>
        <div className="absolute -right-8 -bottom-10 opacity-10 pointer-events-none">
          <Compass className="w-80 h-80" />
        </div>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm mb-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Ô tìm kiếm theo tên khóa học hoặc mô tả */}
          <div className="md:col-span-8 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              placeholder="Tìm kiếm theo tên khóa học hoặc nội dung..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition shadow-inner"
            />
          </div>

          {/* Dropdown danh mục */}
          <div className="md:col-span-4 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Filter className="w-4 h-4" />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition cursor-pointer appearance-none shadow-inner"
            >
              <option value="all">Tất cả danh mục ({courses.length})</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-500 text-xs">
              ▼
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách Khóa học (Course Grid) */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
          <p className="mt-3 text-sm font-medium text-slate-600">Đang tải danh sách khóa học...</p>
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((c) => {
            const categoryName = typeof c.category === 'object' ? c.category?.name : 'Chung';
            const teacherName = typeof c.teacher === 'object' ? c.teacher?.name : 'Giảng viên';
            const enrollStatus = enrollmentStatusMap[c._id];
            const isApproved = enrollStatus === 'approved';
            const isPending = enrollStatus === 'pending';
            const isThisEnrolling = enrollingId === c._id;

            return (
              <div
                key={c._id}
                className="group bg-white rounded-2xl border border-slate-200/90 hover:border-blue-300 p-6 flex flex-col justify-between hover:shadow-md transition-all duration-200 relative overflow-hidden"
              >
                {/* Viền màu trên card */}
                <div className="absolute top-0 inset-x-0 h-1 bg-blue-600 opacity-0 group-hover:opacity-100 transition-opacity" />

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                      {categoryName}
                    </span>
                    {isApproved && (
                      <span className="inline-flex items-center text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Đã tham gia
                      </span>
                    )}
                    {isPending && (
                      <span className="inline-flex items-center text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        <Clock className="w-3.5 h-3.5 mr-1" />
                        Chờ duyệt
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {c.title}
                  </h3>

                  <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {c.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-4">
                    <div className="flex items-center font-medium">
                      <UserIcon className="w-3.5 h-3.5 mr-1 text-slate-500" />
                      <span className="truncate max-w-[140px]">{teacherName}</span>
                    </div>
                    <div className="flex items-center font-semibold text-blue-600">
                      <FileText className="w-3.5 h-3.5 mr-1" />
                      <span>{c.materials?.length || 0} bài học</span>
                    </div>
                  </div>

                  {/* Nút hành động: Ghi danh học / Chờ duyệt / Vào học */}
                  {isApproved ? (
                    <button
                      onClick={() => navigate(`/courses/${c._id}`)}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 transition shadow-sm"
                    >
                      <span>Vào học ngay</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : isPending ? (
                    <button
                      onClick={() => navigate(`/courses/${c._id}`)}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition"
                    >
                      <Clock className="w-4 h-4" />
                      <span>Đang chờ Admin duyệt</span>
                    </button>
                  ) : (
                    <button
                      disabled={isThisEnrolling}
                      onClick={() => handleEnroll(c._id, c.title)}
                      className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isThisEnrolling ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Đang gửi yêu cầu...</span>
                        </>
                      ) : (
                        <>
                          <BookOpen className="w-4 h-4" />
                          <span>Đăng ký học</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto text-blue-500 mb-4 shadow-inner">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Không tìm thấy khóa học nào</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Không có kết quả phù hợp với từ khóa tìm kiếm hoặc danh mục đã chọn. Thử thay đổi điều kiện lọc xem sao nhé!
          </p>
          {(searchTerm || selectedCategory !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
              }}
              className="mt-5 inline-flex items-center px-4 py-2 rounded-xl text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 transition"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default CourseCatalog;
