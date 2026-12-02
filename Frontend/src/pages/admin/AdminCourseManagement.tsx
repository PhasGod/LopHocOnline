import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Loader2,
  Mail,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import type { AdminCourseSummary, Category, Enrollment, User } from '../../types';

type ActiveTab = 'courses' | 'pending';

const extractErrorMessage = (err: unknown, fallback: string): string => {
  const axiosErr = err as {
    response?: { data?: { error?: string; message?: string } };
    message?: string;
  };
  return (
    axiosErr?.response?.data?.error ||
    axiosErr?.response?.data?.message ||
    axiosErr?.message ||
    fallback
  );
};

const formatDate = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatDateTime = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const resolveCourseCategory = (
  cat: AdminCourseSummary['category']
): { id: string; name: string } => {
  if (!cat) return { id: '', name: 'Chưa phân loại' };
  if (typeof cat === 'string') return { id: cat, name: cat };
  return { id: cat._id, name: cat.name };
};

const resolveCourseTeacher = (
  teacher: AdminCourseSummary['teacher']
): { id: string; name: string; email: string } => {
  if (!teacher) return { id: '', name: 'Chưa gán giảng viên', email: '' };
  if (typeof teacher === 'string') return { id: teacher, name: teacher, email: '' };
  return { id: teacher._id, name: teacher.name, email: teacher.email };
};

const resolveEnrollmentStudent = (
  student: Enrollment['student']
): { id: string; name: string; email: string; isBlocked?: boolean } => {
  if (!student) return { id: '', name: 'Học viên', email: '' };
  if (typeof student === 'string') return { id: student, name: student, email: '' };
  return {
    id: student._id,
    name: student.name,
    email: student.email,
    isBlocked: student.isBlocked,
  };
};

const resolveEnrollmentCourse = (
  course: Enrollment['course']
): { id: string; title: string; teacherName: string } => {
  if (!course) return { id: '', title: 'Khóa học', teacherName: '' };
  if (typeof course === 'string') return { id: course, title: course, teacherName: '' };
  const teacher = resolveCourseTeacher(course.teacher);
  return {
    id: course._id,
    title: course.title,
    teacherName: teacher.name,
  };
};

export const AdminCourseManagement: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab: ActiveTab = searchParams.get('tab') === 'pending' ? 'pending' : 'courses';
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialTab);

  // Core data states
  const [courses, setCourses] = useState<AdminCourseSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [pendingEnrollments, setPendingEnrollments] = useState<Enrollment[]>([]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Filters
  const [courseSearch, setCourseSearch] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [pendingSearch, setPendingSearch] = useState<string>('');

  // Processing state for row actions
  const [processingEnrollmentId, setProcessingEnrollmentId] = useState<string | null>(null);

  // Edit Course Modal state
  const [editingCourse, setEditingCourse] = useState<AdminCourseSummary | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editCategoryId, setEditCategoryId] = useState<string>('');
  const [editTeacherId, setEditTeacherId] = useState<string>('');
  const [isSavingCourse, setIsSavingCourse] = useState<boolean>(false);

  // Delete Course Modal state
  const [deletingCourse, setDeletingCourse] = useState<AdminCourseSummary | null>(null);
  const [isDeletingCourse, setIsDeletingCourse] = useState<boolean>(false);

  // Course Enrollments Modal state
  const [managingCourse, setManagingCourse] = useState<AdminCourseSummary | null>(null);
  const [courseEnrollments, setCourseEnrollments] = useState<Enrollment[]>([]);
  const [isLoadingCourseEnrollments, setIsLoadingCourseEnrollments] = useState<boolean>(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [manualStudentEmail, setManualStudentEmail] = useState<string>('');
  const [isEnrollingStudent, setIsEnrollingStudent] = useState<boolean>(false);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text });
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const paramTab = searchParams.get('tab') === 'pending' ? 'pending' : 'courses';
    setActiveTab(paramTab);
  }, [searchParams]);

  const handleSwitchTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'pending' ? { tab: 'pending' } : {});
  };

  const fetchAllData = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage('');
      const [coursesData, categoriesData, usersData, pendingData] = await Promise.all([
        adminApi.getCourses(),
        adminApi.getCategories(),
        adminApi.getAllUsers(),
        adminApi.getEnrollments({ status: 'pending' }),
      ]);
      setCourses(coursesData);
      setCategories(categoriesData);
      setUsers(usersData);
      setPendingEnrollments(pendingData);
    } catch (err) {
      setErrorMessage(extractErrorMessage(err, 'Không thể tải dữ liệu khóa học và ghi danh.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAllData();
  }, [fetchAllData]);

  // Derived collections
  const instructorCandidates = useMemo(
    () =>
      users
        .filter((u) => (u.role === 'teacher' || u.role === 'admin') && !u.isBlocked)
        .sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [users]
  );

  const studentCandidates = useMemo(
    () =>
      users
        .filter((u) => u.role === 'student' && !u.isBlocked)
        .sort((a, b) => a.name.localeCompare(b.name, 'vi')),
    [users]
  );

  const filteredCourses = useMemo(() => {
    const keyword = courseSearch.trim().toLowerCase();
    return courses.filter((course) => {
      const cat = resolveCourseCategory(course.category);
      const teacher = resolveCourseTeacher(course.teacher);
      if (categoryFilter !== 'all' && cat.id !== categoryFilter) {
        return false;
      }
      if (!keyword) return true;
      return (
        course.title.toLowerCase().includes(keyword) ||
        course.description.toLowerCase().includes(keyword) ||
        teacher.name.toLowerCase().includes(keyword) ||
        teacher.email.toLowerCase().includes(keyword) ||
        cat.name.toLowerCase().includes(keyword)
      );
    });
  }, [courses, courseSearch, categoryFilter]);

  const filteredPendingEnrollments = useMemo(() => {
    const keyword = pendingSearch.trim().toLowerCase();
    if (!keyword) return pendingEnrollments;
    return pendingEnrollments.filter((enr) => {
      const student = resolveEnrollmentStudent(enr.student);
      const course = resolveEnrollmentCourse(enr.course);
      return (
        student.name.toLowerCase().includes(keyword) ||
        student.email.toLowerCase().includes(keyword) ||
        course.title.toLowerCase().includes(keyword) ||
        course.teacherName.toLowerCase().includes(keyword)
      );
    });
  }, [pendingEnrollments, pendingSearch]);

  const summaryStats = useMemo(() => {
    const totalCourses = courses.length;
    const totalApproved = courses.reduce((acc, c) => acc + (c.approvedStudentsCount || 0), 0);
    const totalPending = pendingEnrollments.length;
    return { totalCourses, totalApproved, totalPending };
  }, [courses, pendingEnrollments]);

  // Open Edit Course Modal
  const openEditCourseModal = (course: AdminCourseSummary) => {
    const cat = resolveCourseCategory(course.category);
    const teacher = resolveCourseTeacher(course.teacher);
    setEditingCourse(course);
    setEditTitle(course.title);
    setEditDescription(course.description || '');
    setEditCategoryId(cat.id);
    setEditTeacherId(teacher.id);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    if (!editTitle.trim() || !editDescription.trim()) {
      showToast('error', 'Vui lòng nhập đầy đủ tên khóa học và mô tả.');
      return;
    }

    try {
      setIsSavingCourse(true);
      await adminApi.updateCourse(editingCourse._id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        category: editCategoryId || undefined,
        teacher: editTeacherId || undefined,
      });
      setEditingCourse(null);
      showToast('success', 'Đã cập nhật thông tin khóa học thành công.');
      await fetchAllData();
    } catch (err) {
      showToast('error', extractErrorMessage(err, 'Không thể cập nhật khóa học.'));
    } finally {
      setIsSavingCourse(false);
    }
  };

  // Delete Course
  const handleConfirmDeleteCourse = async () => {
    if (!deletingCourse) return;
    try {
      setIsDeletingCourse(true);
      await adminApi.deleteCourse(deletingCourse._id);
      setDeletingCourse(null);
      showToast('success', `Đã xóa khóa học "${deletingCourse.title}".`);
      await fetchAllData();
    } catch (err) {
      showToast('error', extractErrorMessage(err, 'Không thể xóa khóa học.'));
    } finally {
      setIsDeletingCourse(false);
    }
  };

  // Course Enrollments Modal helpers
  const loadCourseEnrollments = useCallback(
    async (courseId: string) => {
      try {
        setIsLoadingCourseEnrollments(true);
        const data = await adminApi.getEnrollments({ courseId });
        setCourseEnrollments(data);
      } catch (err) {
        showToast('error', extractErrorMessage(err, 'Không thể tải danh sách học viên của khóa học.'));
      } finally {
        setIsLoadingCourseEnrollments(false);
      }
    },
    [showToast]
  );

  const openManageEnrollmentsModal = async (course: AdminCourseSummary) => {
    setManagingCourse(course);
    setSelectedStudentId('');
    setManualStudentEmail('');
    await loadCourseEnrollments(course._id);
  };

  const availableStudentsForModal = useMemo(() => {
    const enrolledIds = new Set(courseEnrollments.map((enr) => resolveEnrollmentStudent(enr.student).id));
    return studentCandidates.filter((s) => !enrolledIds.has(s._id));
  }, [studentCandidates, courseEnrollments]);

  const modalPendingEnrollments = useMemo(
    () => courseEnrollments.filter((enr) => enr.approvalStatus === 'pending'),
    [courseEnrollments]
  );

  const modalApprovedEnrollments = useMemo(
    () => courseEnrollments.filter((enr) => enr.approvalStatus !== 'pending'),
    [courseEnrollments]
  );

  const handleDirectEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingCourse) return;

    const trimmedEmail = manualStudentEmail.trim();
    if (!selectedStudentId && !trimmedEmail) {
      showToast('error', 'Vui lòng chọn học viên hoặc nhập email học viên để ghi danh.');
      return;
    }

    try {
      setIsEnrollingStudent(true);
      await adminApi.enrollStudent(
        managingCourse._id,
        selectedStudentId ? { studentId: selectedStudentId } : { email: trimmedEmail }
      );
      setSelectedStudentId('');
      setManualStudentEmail('');
      showToast('success', 'Đã ghi danh học viên vào khóa học thành công.');
      await Promise.all([loadCourseEnrollments(managingCourse._id), fetchAllData()]);
    } catch (err) {
      showToast('error', extractErrorMessage(err, 'Không thể ghi danh học viên.'));
    } finally {
      setIsEnrollingStudent(false);
    }
  };

  const handleApproveEnrollment = async (enrollmentId: string) => {
    try {
      setProcessingEnrollmentId(enrollmentId);
      await adminApi.approveEnrollment(enrollmentId);
      showToast('success', 'Đã phê duyệt yêu cầu tham gia khóa học.');
      await fetchAllData();
      if (managingCourse) {
        await loadCourseEnrollments(managingCourse._id);
      }
    } catch (err) {
      showToast('error', extractErrorMessage(err, 'Không thể duyệt yêu cầu ghi danh.'));
    } finally {
      setProcessingEnrollmentId(null);
    }
  };

  const handleRemoveEnrollment = async (enrollmentId: string, isPendingRequest: boolean) => {
    try {
      setProcessingEnrollmentId(enrollmentId);
      await adminApi.removeEnrollment(enrollmentId);
      showToast(
        'success',
        isPendingRequest
          ? 'Đã từ chối yêu cầu đăng ký khóa học.'
          : 'Đã gỡ học viên khỏi khóa học.'
      );
      await fetchAllData();
      if (managingCourse) {
        await loadCourseEnrollments(managingCourse._id);
      }
    } catch (err) {
      showToast('error', extractErrorMessage(err, 'Không thể xử lý ghi danh.'));
    } finally {
      setProcessingEnrollmentId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Quản lý Khóa học &amp; Ghi danh
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Điều phối khóa học, phân công giảng viên, phê duyệt đăng ký và ghi danh trực tiếp học viên.
          </p>
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs font-medium text-slate-700 shadow-sm">
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            <span>{summaryStats.totalCourses} khóa học</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
            <UserCheck className="w-3.5 h-3.5" />
            <span>{summaryStats.totalApproved} lượt học viên</span>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            <span>{summaryStats.totalPending} chờ duyệt</span>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-medium shadow-sm ${
            toastMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{toastMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-500 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleSwitchTab('courses')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'courses'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Tất cả Khóa học</span>
          <span
            className={`px-2 py-0.5 text-xs rounded-full ${
              activeTab === 'courses'
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {courses.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleSwitchTab('pending')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'pending'
              ? 'border-blue-600 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Yêu cầu chờ duyệt</span>
          <span
            className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
              pendingEnrollments.length > 0
                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {pendingEnrollments.length}
          </span>
        </button>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="bg-white border border-slate-200/90 rounded-xl p-12 flex flex-col items-center justify-center text-slate-500 shadow-sm">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
          <p className="text-sm font-medium">Đang tải dữ liệu khóa học &amp; ghi danh...</p>
        </div>
      ) : errorMessage ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-700 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => void fetchAllData()}
            className="px-4 py-2 text-sm font-medium bg-white border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors"
          >
            Thử lại
          </button>
        </div>
      ) : activeTab === 'courses' ? (
        /* TAB 1: ALL COURSES */
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Tìm theo tên khóa học, giảng viên, email hoặc danh mục..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div className="sm:w-64">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              >
                <option value="all">Tất cả danh mục ({categories.length})</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Courses Table */}
          {filteredCourses.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-xl p-12 text-center shadow-sm">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-800 font-semibold">Không tìm thấy khóa học phù hợp</p>
              <p className="text-sm text-slate-500 mt-1">
                Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc danh mục.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200/90 rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      <th className="py-3.5 px-4">Khóa học</th>
                      <th className="py-3.5 px-4">Danh mục</th>
                      <th className="py-3.5 px-4">Giảng viên</th>
                      <th className="py-3.5 px-4">Học viên</th>
                      <th className="py-3.5 px-4">Nội dung</th>
                      <th className="py-3.5 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredCourses.map((course) => {
                      const cat = resolveCourseCategory(course.category);
                      const teacher = resolveCourseTeacher(course.teacher);
                      return (
                        <tr
                          key={course._id}
                          className="hover:bg-slate-50/80 transition-colors align-top"
                        >
                          <td className="py-4 px-4 max-w-xs">
                            <p className="font-semibold text-slate-900 line-clamp-1">
                              {course.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                              {course.description}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                              Tạo ngày: {formatDate(course.createdAt)}
                            </p>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                              <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
                              {cat.name}
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            <p className="font-medium text-slate-800">{teacher.name}</p>
                            {teacher.email && (
                              <p className="text-xs text-slate-500">{teacher.email}</p>
                            )}
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 w-fit">
                                <UserCheck className="w-3 h-3" />
                                {course.approvedStudentsCount} đã duyệt
                              </span>
                              {course.pendingStudentsCount > 0 && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 w-fit">
                                  <Clock className="w-3 h-3" />
                                  {course.pendingStudentsCount} chờ duyệt
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <div className="flex flex-wrap gap-1.5 text-xs text-slate-600">
                              <span
                                title="Tài liệu"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                              >
                                <FileText className="w-3 h-3 text-blue-600" />
                                {course.materialsCount} TL
                              </span>
                              <span
                                title="Bài tập"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                              >
                                <GraduationCap className="w-3 h-3 text-emerald-600" />
                                {course.assignmentsCount} BT
                              </span>
                              <span
                                title="Trắc nghiệm"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700"
                              >
                                <HelpCircle className="w-3 h-3 text-amber-600" />
                                {course.quizzesCount} Quiz
                              </span>
                            </div>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void openManageEnrollmentsModal(course)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-600 hover:text-white transition-colors"
                              >
                                <Users className="w-3.5 h-3.5" />
                                <span>Học viên</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => openEditCourseModal(course)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Sửa</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeletingCourse(course)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Xóa</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: GLOBAL PENDING ENROLLMENT REQUESTS */
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pendingSearch}
                onChange={(e) => setPendingSearch(e.target.value)}
                placeholder="Tìm yêu cầu theo tên học viên, email hoặc tên khóa học..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <p className="text-xs text-slate-500 shrink-0">
              Hiển thị <span className="font-semibold text-slate-800">{filteredPendingEnrollments.length}</span>{' '}
              yêu cầu đang chờ Admin phê duyệt
            </p>
          </div>

          {filteredPendingEnrollments.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-xl p-12 text-center shadow-sm">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              <p className="text-slate-900 font-semibold">Không có yêu cầu nào đang chờ duyệt</p>
              <p className="text-sm text-slate-500 mt-1">
                Tất cả yêu cầu đăng ký khóa học của học viên đã được xử lý.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200/90 rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      <th className="py-3.5 px-4">Học viên</th>
                      <th className="py-3.5 px-4">Khóa học đăng ký</th>
                      <th className="py-3.5 px-4">Thời gian gửi</th>
                      <th className="py-3.5 px-4">Trạng thái</th>
                      <th className="py-3.5 px-4 text-right">Phê duyệt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredPendingEnrollments.map((enr) => {
                      const student = resolveEnrollmentStudent(enr.student);
                      const course = resolveEnrollmentCourse(enr.course);
                      const isRowBusy = processingEnrollmentId === enr._id;
                      return (
                        <tr key={enr._id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900">{student.name}</span>
                              {student.isBlocked && (
                                <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-rose-50 text-rose-700 border border-rose-200">
                                  Đang bị khóa
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                              <Mail className="w-3 h-3" />
                              <span>{student.email}</span>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <p className="font-medium text-slate-900">{course.title}</p>
                            {course.teacherName && (
                              <p className="text-xs text-slate-500 mt-0.5">
                                GV: {course.teacherName}
                              </p>
                            )}
                          </td>

                          <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {formatDateTime(enr.enrolledAt || enr.createdAt)}
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3.5 h-3.5" />
                              Chờ duyệt
                            </span>
                          </td>

                          <td className="py-4 px-4 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => void handleApproveEnrollment(enr._id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50 transition-colors"
                              >
                                {isRowBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>Duyệt</span>
                              </button>

                              <button
                                type="button"
                                disabled={isRowBusy}
                                onClick={() => void handleRemoveEnrollment(enr._id, true)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white disabled:opacity-50 transition-colors"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                <span>Từ chối</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: EDIT COURSE & REASSIGN TEACHER */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Chỉnh sửa Khóa học</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cập nhật thông tin, danh mục hoặc điều phối lại giảng viên phụ trách.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Tên khóa học <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Mô tả khóa học <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Danh mục
                  </label>
                  <select
                    value={editCategoryId}
                    onChange={(e) => setEditCategoryId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Giảng viên phụ trách
                  </label>
                  <select
                    value={editTeacherId}
                    onChange={(e) => setEditTeacherId(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    {instructorCandidates.map((inst) => (
                      <option key={inst._id} value={inst._id}>
                        {inst.name} ({inst.role === 'admin' ? 'Admin' : 'GV'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSavingCourse}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {isSavingCourse && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: DELETE COURSE CONFIRMATION */}
      {deletingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Xác nhận xóa khóa học</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Bạn có chắc chắn muốn xóa khóa học{' '}
                  <span className="font-semibold text-slate-900">"{deletingCourse.title}"</span>?
                  Toàn bộ tài liệu, bài tập, bài nộp và ghi danh của khóa học này sẽ bị xóa vĩnh viễn.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeletingCourse(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeletingCourse}
                onClick={() => void handleConfirmDeleteCourse()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm disabled:opacity-50"
              >
                {isDeletingCourse && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Xóa khóa học</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: COURSE ENROLLMENTS MANAGEMENT */}
      {managingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Quản lý Học viên &amp; Ghi danh
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Khóa học: <span className="font-semibold text-slate-900">{managingCourse.title}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagingCourse(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Direct Enroll Form */}
              <form
                onSubmit={handleDirectEnrollStudent}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <UserPlus className="w-4 h-4 text-blue-600" />
                  <span>Ghi danh trực tiếp học viên (tự động duyệt)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Chọn học viên từ danh sách
                    </label>
                    <select
                      value={selectedStudentId}
                      onChange={(e) => {
                        setSelectedStudentId(e.target.value);
                        if (e.target.value) setManualStudentEmail('');
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    >
                      <option value="">-- Chọn học viên ({availableStudentsForModal.length} khả dụng) --</option>
                      {availableStudentsForModal.map((st) => (
                        <option key={st._id} value={st._id}>
                          {st.name} ({st.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Hoặc nhập Email học viên
                    </label>
                    <input
                      type="email"
                      value={manualStudentEmail}
                      onChange={(e) => {
                        setManualStudentEmail(e.target.value);
                        if (e.target.value) setSelectedStudentId('');
                      }}
                      placeholder="vd: student@example.com"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isEnrollingStudent}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50 transition-colors"
                  >
                    {isEnrollingStudent ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="w-3.5 h-3.5" />
                    )}
                    <span>Ghi danh ngay</span>
                  </button>
                </div>
              </form>

              {isLoadingCourseEnrollments ? (
                <div className="py-10 flex flex-col items-center justify-center text-slate-500">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600 mb-2" />
                  <p className="text-xs">Đang tải danh sách học viên...</p>
                </div>
              ) : (
                <>
                  {/* Pending Requests in this course */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span>Yêu cầu chờ duyệt ({modalPendingEnrollments.length})</span>
                      </h3>
                    </div>

                    {modalPendingEnrollments.length === 0 ? (
                      <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
                        Không có yêu cầu nào đang chờ duyệt cho khóa học này.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 border border-amber-200 rounded-xl overflow-hidden bg-amber-50/30">
                        {modalPendingEnrollments.map((enr) => {
                          const student = resolveEnrollmentStudent(enr.student);
                          const isBusy = processingEnrollmentId === enr._id;
                          return (
                            <div
                              key={enr._id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                            >
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{student.name}</p>
                                <p className="text-xs text-slate-600">
                                  {student.email} • Gửi lúc {formatDateTime(enr.enrolledAt || enr.createdAt)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleApproveEnrollment(enr._id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Duyệt</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleRemoveEnrollment(enr._id, true)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white rounded-lg disabled:opacity-50"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Từ chối</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Approved Students in this course */}
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-emerald-600" />
                      <span>Học viên đã được duyệt ({modalApprovedEnrollments.length})</span>
                    </h3>

                    {modalApprovedEnrollments.length === 0 ? (
                      <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3">
                        Chưa có học viên nào tham gia khóa học này.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                        {modalApprovedEnrollments.map((enr) => {
                          const student = resolveEnrollmentStudent(enr.student);
                          const isBusy = processingEnrollmentId === enr._id;
                          return (
                            <div
                              key={enr._id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/60"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-semibold text-slate-900">
                                    {student.name}
                                  </p>
                                  <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Đã duyệt
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500">
                                  {student.email} • Tham gia {formatDate(enr.enrolledAt || enr.createdAt)}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleRemoveEnrollment(enr._id, false)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-600 hover:text-white rounded-lg disabled:opacity-50 shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Gỡ ghi danh</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setManagingCourse(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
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
