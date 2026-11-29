import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import {
  GraduationCap,
  BookOpen,
  Briefcase,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';

export const Home: React.FC = () => {
  const { user, isAuthenticated } = useAuth();

  const primaryCtaClass =
    'inline-flex items-center bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-lg shadow-sm hover:shadow transition-all';
  const secondaryCtaClass =
    'inline-flex items-center bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-2.5 rounded-lg transition-all';

  return (
    <div className="bg-[#F8FAFC]">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-b from-blue-50/50 via-[#F8FAFC] to-[#F8FAFC] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Nâng tầm tri thức cùng <br />
            <span className="text-blue-600">LopHocOnline</span>
          </h1>

          <p className="mt-6 max-w-2xl mx-auto text-lg text-slate-600">
            Hệ thống hỗ trợ học viên tham gia lớp học trực tuyến, làm bài tập và nhận phản hồi chi tiết từ giảng viên; giúp nhà trường quản lý giảng dạy chuyên nghiệp.
          </p>

          {/* Quick CTA Buttons */}
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {isAuthenticated ? (
              <>
                {user?.role === 'student' && (
                  <Link to="/dashboard" className={primaryCtaClass}>
                    <BookOpen className="w-5 h-5 mr-2" />
                    Đến Dashboard Học tập
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                )}
                {user?.role === 'teacher' && (
                  <Link to="/teacher/courses" className={primaryCtaClass}>
                    <Briefcase className="w-5 h-5 mr-2" />
                    Quản lý lớp học của tôi
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                )}
                {user?.role === 'admin' && (
                  <Link to="/admin" className={primaryCtaClass}>
                    <ShieldCheck className="w-5 h-5 mr-2" />
                    Bảng điều khiển Quản trị
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                )}
                <Link to="/courses" className={secondaryCtaClass}>
                  Khám phá danh mục
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className={primaryCtaClass}>
                  Bắt đầu ngay hôm nay
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
                <Link to="/login" className={secondaryCtaClass}>
                  Đăng nhập tài khoản
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Feature Highlights Grid (3 Roles Cards) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm hover:border-slate-300 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Dành cho Học viên</h3>
            <p className="mt-2 text-slate-500 text-sm leading-relaxed">
              Đăng ký khóa học dễ dàng, học tập qua video/tài liệu bài giảng và nộp bài tập trực tuyến đúng hạn.
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm hover:border-slate-300 transition-all">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Dành cho Giảng viên</h3>
            <p className="mt-2 text-slate-500 text-sm leading-relaxed">
              Soạn giáo trình, tạo bài tập, chấm điểm và nhận xét trực tiếp bài làm của học viên một cách khoa học.
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-sm hover:border-slate-300 transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Quản trị viên (Admin)</h3>
            <p className="mt-2 text-slate-500 text-sm leading-relaxed">
              Kiểm soát người dùng, phân quyền truy cập, quản lý danh mục khóa học và theo dõi toàn bộ hệ thống.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
