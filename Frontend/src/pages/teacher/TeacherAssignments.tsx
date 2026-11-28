import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { teacherApi } from '../../api/teacherApi';
import type { Course } from '../../types';
import {
  FileText,
  BookOpen,
  ArrowRight,
  Loader2,
  Calendar,
  Layers,
} from 'lucide-react';

export const TeacherAssignments: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const loadCourses = async () => {
      try {
        const data = await teacherApi.getMyCourses(user?.role === 'admin' ? undefined : user?._id);
        if (isMounted) {
          setCourses(data);
        }
      } catch {
        // error handling
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadCourses();

    return () => {
      isMounted = false;
    };
  }, [user?._id, user?.role]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-2">
          <FileText className="w-3.5 h-3.5 text-indigo-600" />
          Khu vực Bài tập Giảng viên
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Quản lý Bài tập theo Lớp học
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Chọn một khóa học của thầy/cô để xem danh sách bài tập đã giao, tạo bài tập mới hoặc chấm điểm bài nộp của sinh viên.
        </p>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-16 flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <p className="mt-4 text-sm font-medium text-slate-600">Đang tải danh sách lớp học...</p>
        </div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mx-auto text-indigo-500 mb-4">
            <BookOpen className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">Chưa có khóa học nào</h3>
          <p className="mt-2 text-sm text-slate-500 max-w-sm mx-auto">
            Thầy/cô cần tạo khóa học trước khi có thể giao bài tập cho sinh viên.
          </p>
          <Link
            to="/teacher/courses/new"
            className="mt-5 inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
          >
            Tạo khóa học mới
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const categoryName =
              typeof course.category === 'object' && course.category
                ? course.category.name
                : 'Chưa phân loại';

            return (
              <div
                key={course._id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                <div className="p-6">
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

                  <h3 className="text-lg font-bold text-slate-900 line-clamp-1">
                    {course.title}
                  </h3>

                  <p className="mt-2 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                </div>

                <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">
                    {course.materials?.length || 0} bài học
                  </span>
                  <button
                    onClick={() => navigate(`/teacher/courses/${course._id}/assignments`)}
                    className="inline-flex items-center px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition"
                  >
                    <FileText className="w-3.5 h-3.5 mr-1.5" />
                    Quản lý bài tập
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TeacherAssignments;
