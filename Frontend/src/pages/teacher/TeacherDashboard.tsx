import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { teacherApi } from '../../api/teacherApi';
import { useToast } from '../../components/Toast';
import type { Course, Enrollment } from '../../types';
import {
  BookOpen,
  Plus,
  Users,
  FileText,
  Edit,
  Trash2,
  Search,
  Loader2,
  Calendar,
  Layers,
  X,
  AlertTriangle,
  FolderOpen,
  Trophy,
} from 'lucide-react';

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { success, error: showError } = useToast();

  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  // State cho Modal "Xem học viên"
  const [selectedCourseForStudents, setSelectedCourseForStudents] = useState<Course | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<Enrollment[]>([]);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);

  // State cho Modal "Xác nhận xóa"
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchCourses = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await teacherApi.getMyCourses(user?.role === 'admin' ? undefined : user?._id);
      setCourses(data);
    } catch {
      showError('Không thể tải danh sách khóa học. Vui lòng thử lại!');
    } finally {
      setIsLoading(false);
    }
  }, [user?._id, user?.role, showError]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  // Xử lý mở modal xem danh sách học viên
  const handleOpenStudentsModal = async (course: Course) => {
    setSelectedCourseForStudents(course);
    setLoadingStudents(true);
    try {
      const students = await teacherApi.getCourseStudents(course._id);
      setEnrolledStudents(students);
    } catch {
      showError('Không thể tải danh sách học viên của khóa học.');
    } finally {
      setLoadingStudents(false);
    }
  };

  // Xử lý xóa khóa học
  const handleConfirmDelete = async () => {
    if (!courseToDelete) return;
    try {
      setIsDeleting(true);
      await teacherApi.deleteCourse(courseToDelete._id);
      success('Xóa khóa học thành công', `Đã xóa "${courseToDelete.title}" khỏi hệ thống.`);
      setCourseToDelete(null);
      fetchCourses();
    } catch {
      showError('Xóa khóa học thất bại', 'Có lỗi xảy ra, vui lòng thử lại sau.');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredCourses = courses.filter((c) => {
    const titleMatch = c.title.toLowerCase().includes(searchTerm.toLowerCase());
    const categoryName = typeof c.category === 'object' && c.category ? c.category.name : '';
    const catMatch = categoryName.toLowerCase().includes(searchTerm.toLowerCase());
    return titleMatch || catMatch;
  });

  // Tính tổng số tài liệu bài giảng
  const totalMaterials = courses.reduce((acc, c) => acc + (c.materials?.length || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-2">
            <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
            Không gian làm việc Giảng viên
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Quản lý Lớp học & Khóa học
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Xin chào thầy/cô <span className="font-semibold text-slate-800">{user?.name}</span>, quản lý các khóa học và bài tập của bạn tại đây.
          </p>
        </div>

        <Link
          to="/teacher/courses/new"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
        >
          <Plus className="w-4 h-4 mr-2" />
          Tạo khóa học mới
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Khóa học của tôi</p>
            <p className="text-2xl font-extrabold text-slate-800">{courses.length} Lớp</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <FolderOpen className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tài liệu đã đăng tải</p>
            <p className="text-2xl font-extrabold text-slate-800">{totalMaterials} Bài học</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tác vụ nhanh</p>
            <p className="text-sm font-medium text-slate-600">Giao bài tập & Chấm điểm</p>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative max-w-md w-full">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Tìm theo tên khóa học hoặc danh mục..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="block w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
          />
        </div>
        <span className="text-xs text-slate-500 self-center">
          Hiển thị <strong>{filteredCourses.length}</strong> / {courses.length} khóa học
        </span>
      </div>

      {/* Courses List */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <p className="mt-4 text-sm font-medium text-slate-600">Đang tải danh sách khóa học...</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mx-auto text-indigo-500 mb-4">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">
            {courses.length === 0 ? 'Bạn chưa có khóa học nào' : 'Không tìm thấy khóa học phù hợp'}
          </h3>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            {courses.length === 0
              ? 'Bắt đầu tạo khóa học đầu tiên để chia sẻ kiến thức và tài liệu cho sinh viên của bạn.'
              : 'Hãy thử tìm kiếm với từ khóa khác.'}
          </p>
          {courses.length === 0 && (
            <Link
              to="/teacher/courses/new"
              className="mt-5 inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Tạo khóa học ngay
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => {
            const categoryName =
              typeof course.category === 'object' && course.category
                ? course.category.name
                : 'Chưa phân loại';

            return (
              <div
                key={course._id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      <Layers className="w-3 h-3 mr-1" />
                      {categoryName}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center">
                      <Calendar className="w-3 h-3 mr-1" />
                      {course.createdAt ? new Date(course.createdAt).toLocaleDateString('vi-VN') : ''}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-800 line-clamp-1 hover:text-indigo-600 transition">
                    {course.title}
                  </h3>

                  <p className="mt-2 text-xs text-slate-500 line-clamp-3 leading-relaxed">
                    {course.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-medium">
                    <span className="flex items-center">
                      <FolderOpen className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      {course.materials?.length || 0} bài học / tài liệu
                    </span>
                    <button
                      onClick={() => handleOpenStudentsModal(course)}
                      className="text-indigo-600 hover:text-indigo-800 hover:underline flex items-center"
                    >
                      <Users className="w-3.5 h-3.5 mr-1" />
                      Xem học viên
                    </button>
                  </div>
                </div>

                {/* Course Card Action Buttons */}
                <div className="p-4 bg-slate-50/70 border-t border-slate-100 grid grid-cols-3 gap-2">
                  <button
                    onClick={() => navigate(`/teacher/courses/${course._id}/assignments`)}
                    className="inline-flex items-center justify-center px-2 py-2 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-100/70 hover:bg-indigo-200 transition"
                    title="Quản lý bài tập của khóa học"
                  >
                    <FileText className="w-3.5 h-3.5 mr-1" />
                    Bài tập
                  </button>

                  <button
                    onClick={() => navigate(`/teacher/courses/${course._id}/edit`)}
                    className="inline-flex items-center justify-center px-2 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition"
                    title="Chỉnh sửa khóa học"
                  >
                    <Edit className="w-3.5 h-3.5 mr-1 text-slate-500" />
                    Sửa
                  </button>

                  <button
                    onClick={() => setCourseToDelete(course)}
                    className="inline-flex items-center justify-center px-2 py-2 rounded-lg text-xs font-semibold text-rose-600 bg-white border border-rose-200 hover:bg-rose-50 transition"
                    title="Xóa khóa học"
                  >
                    <Trash2 className="w-3.5 h-3.5 mr-1 text-rose-500" />
                    Xóa
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MODAL XEM HỌC VIÊN ================= */}
      {selectedCourseForStudents && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  Danh sách sinh viên đã ghi danh
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Khóa học: <span className="font-semibold text-indigo-600">{selectedCourseForStudents.title}</span>
                </p>
              </div>
              <button
                onClick={() => setSelectedCourseForStudents(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1">
              {loadingStudents ? (
                <div className="py-12 flex flex-col items-center justify-center">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                  <p className="mt-2 text-xs text-slate-500">Đang tải danh sách học viên...</p>
                </div>
              ) : enrolledStudents.length === 0 ? (
                <div className="py-10 text-center">
                  <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">Chưa có sinh viên nào ghi danh</p>
                  <p className="text-xs text-slate-400 mt-1">Khi sinh viên đăng ký, danh sách sẽ hiển thị tại đây.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  <div className="pb-3 text-xs font-semibold text-slate-400 uppercase tracking-wider grid grid-cols-12 gap-3">
                    <span className="col-span-5">Thông tin sinh viên</span>
                    <span className="col-span-4">Tiến độ &amp; Trạng thái</span>
                    <span className="col-span-3 text-right">Điểm TB / Ghi danh</span>
                  </div>
                  {enrolledStudents.map((enrollment) => {
                    const student = enrollment.student;
                    const studentName = typeof student === 'object' && student ? student.name : 'Sinh viên';
                    const studentEmail = typeof student === 'object' && student ? student.email : '';
                    const avatar = typeof student === 'object' && student && 'avatar' in student ? student.avatar : undefined;
                    const progress = enrollment.progress;
                    const progressPercent = progress?.progressPercent ?? 0;
                    const isCompleted = (progress?.status || enrollment.status) === 'completed';

                    return (
                      <div key={enrollment._id} className="py-3.5 grid grid-cols-12 gap-3 items-center">
                        <div className="col-span-5 flex items-center space-x-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0">
                            {avatar ? (
                              <img src={avatar} alt={studentName} className="w-full h-full rounded-full object-cover" />
                            ) : (
                              studentName.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800 truncate">{studentName}</p>
                            <p className="text-xs text-slate-500 truncate">{studentEmail}</p>
                          </div>
                        </div>

                        <div className="col-span-4">
                          <div className="flex items-center justify-between text-xs mb-1">
                            {isCompleted ? (
                              <span className="inline-flex items-center font-bold text-emerald-700">
                                <Trophy className="w-3 h-3 mr-1 text-emerald-600" />
                                Đã hoàn thành
                              </span>
                            ) : (
                              <span className="font-medium text-slate-600">Đang học</span>
                            )}
                            <span className={`font-bold ${isCompleted ? 'text-emerald-600' : 'text-indigo-600'}`}>
                              {progressPercent}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                          {progress && (
                            <p className="text-[11px] text-slate-400 mt-1">
                              {progress.completedMaterialsCount}/{progress.totalMaterialsCount} bài · {progress.passedAssignmentsCount}/{progress.totalAssignmentsCount} BT đạt
                            </p>
                          )}
                        </div>

                        <div className="col-span-3 text-right">
                          {progress && progress.averageScore10 !== null ? (
                            <p className="text-xs font-bold text-slate-800">
                              {progress.averageScore10}/10{' '}
                              <span className="text-indigo-600">
                                ({progress.gpa4?.toFixed(1)} · {progress.letterGrade})
                              </span>
                            </p>
                          ) : (
                            <p className="text-xs text-slate-400 italic">Chưa có điểm</p>
                          )}
                          <span className="text-[11px] text-slate-400">
                            {enrollment.enrolledAt
                              ? new Date(enrollment.enrolledAt).toLocaleDateString('vi-VN')
                              : 'Vừa xong'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/50 flex justify-end">
              <button
                onClick={() => setSelectedCourseForStudents(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL XÁC NHẬN XÓA KHÓA HỌC ================= */}
      {courseToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 text-center">Xác nhận xóa khóa học</h3>
            <p className="mt-2 text-sm text-slate-500 text-center leading-relaxed">
              Bạn có chắc chắn muốn xóa khóa học <strong className="text-slate-800">"{courseToDelete.title}"</strong> không? Toàn bộ tài liệu bài giảng và dữ liệu ghi danh sẽ bị xóa vĩnh viễn.
            </p>

            <div className="mt-6 flex space-x-3">
              <button
                onClick={() => setCourseToDelete(null)}
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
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

export default TeacherDashboard;
