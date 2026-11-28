import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  GraduationCap,
  BookOpen,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export const Home: React.FC = () => {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-b from-indigo-50/60 via-white to-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-100/80 text-indigo-700 border border-indigo-200 mb-6">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            Nền tảng học tập & quản lý lớp học thế hệ mới
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Nâng tầm tri thức cùng <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800">
              LopHocOnline
            </span>
          </h1>

          <p className="mt-6 max-w-2xl mx-auto text-lg text-slate-600">
            Hệ thống hỗ trợ học viên tham gia lớp học trực tuyến, làm bài tập và nhận phản hồi chi tiết từ giảng viên; giúp nhà trường quản lý giảng dạy chuyên nghiệp.
          </p>

          {/* Quick CTA Buttons */}
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {isAuthenticated ? (
              <>
                {user?.role === 'student' && (
                  <Link
                    to="/my-courses"
                    className="inline-flex items-center px-6 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition"
                  >
                    <BookOpen className="w-5 h-5 mr-2" />
                    Đến Khóa học của tôi
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                )}
                {user?.role === 'teacher' && (
                  <Link
                    to="/teacher/courses"
                    className="inline-flex items-center px-6 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition"
                  >
                    <Briefcase className="w-5 h-5 mr-2" />
                    Quản lý lớp học của tôi
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                )}
                {user?.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center px-6 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition"
                  >
                    <ShieldCheck className="w-5 h-5 mr-2" />
                    Bảng điều khiển Quản trị
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                )}
                <Link
                  to="/courses"
                  className="inline-flex items-center px-6 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Khám phá danh mục
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center px-6 py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition"
                >
                  Bắt đầu ngay hôm nay
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center px-6 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Đăng nhập tài khoản
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Feature Highlights Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-100">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Dành cho Học viên</h3>
            <p className="mt-2 text-sm text-slate-600">
              Đăng ký khóa học dễ dàng, học tập qua video/tài liệu bài giảng và nộp bài tập trực tuyến đúng hạn.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-4">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Dành cho Giảng viên</h3>
            <p className="mt-2 text-sm text-slate-600">
              Soạn giáo trình, tạo bài tập, chấm điểm và nhận xét trực tiếp bài làm của học viên một cách khoa học.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Quản trị viên (Admin)</h3>
            <p className="mt-2 text-sm text-slate-600">
              Kiểm soát người dùng, phân quyền truy cập, quản lý danh mục khóa học và theo dõi toàn bộ hệ thống.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
