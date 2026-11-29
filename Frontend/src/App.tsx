import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { ToastProvider } from './components/Toast';
import { ProtectedRoute } from './routes/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { SidebarLayout } from './layouts/SidebarLayout';

// Các trang công khai & chung (Pages)
import { Home } from './pages/Home';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { Unauthorized } from './pages/Unauthorized';
import { NotFound } from './pages/NotFound';
import { AccountPage } from './pages/AccountPage';

// Các trang dành cho Học viên (Student)
import { CourseCatalog } from './pages/student/CourseCatalog';
import { MyCourses } from './pages/student/MyCourses';
import { CourseDetail } from './pages/student/CourseDetail';
import { AssignmentDetail } from './pages/student/AssignmentDetail';
import { QuizDetail } from './pages/student/QuizDetail';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentCalendar } from './pages/student/StudentCalendar';

// Các trang dành cho Giảng viên (Teacher)
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { CourseEditor } from './pages/teacher/CourseEditor';
import { ManageAssignments } from './pages/teacher/ManageAssignments';
import { GradeSubmissions } from './pages/teacher/GradeSubmissions';
import { TeacherAssignments } from './pages/teacher/TeacherAssignments';
import { QuizResults } from './pages/teacher/QuizResults';

// Các trang dành cho Quản trị viên (Admin)
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUserManagement } from './pages/admin/AdminUserManagement';
import { AdminCategoryManagement } from './pages/admin/AdminCategoryManagement';
import { AdminCourseManagement } from './pages/admin/AdminCourseManagement';

const currentYear = new Date().getFullYear();

const AppRoutes: React.FC = () => (
  <Routes>
    {/* ================= PUBLIC ROUTES ================= */}
    <Route path="/" element={<Home />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route path="/unauthorized" element={<Unauthorized />} />

    {/* ================= DÙNG CHUNG (Student, Teacher, Admin) ================= */}
    <Route element={<ProtectedRoute allowedRoles={['student', 'teacher', 'admin']} />}>
      <Route path="/courses" element={<CourseCatalog />} />
      <Route path="/courses/:id" element={<CourseDetail />} />
      <Route path="/account" element={<AccountPage />} />
    </Route>

    {/* ================= STUDENT ROUTES ================= */}
    <Route element={<ProtectedRoute allowedRoles={['student', 'admin']} />}>
      <Route path="/dashboard" element={<StudentDashboard />} />
      <Route path="/calendar" element={<StudentCalendar />} />
      <Route path="/my-courses" element={<MyCourses />} />
      <Route path="/assignments/:id" element={<AssignmentDetail />} />
      <Route path="/quizzes/:id" element={<QuizDetail />} />
    </Route>

    {/* ================= TEACHER ROUTES ================= */}
    <Route element={<ProtectedRoute allowedRoles={['teacher', 'admin']} />}>
      <Route path="/teacher" element={<Navigate to="/teacher/dashboard" replace />} />
      <Route path="/teacher/courses" element={<Navigate to="/teacher/dashboard" replace />} />
      <Route path="/teacher/dashboard" element={<TeacherDashboard />} />
      <Route path="/teacher/courses/new" element={<CourseEditor />} />
      <Route path="/teacher/courses/:id/edit" element={<CourseEditor />} />
      <Route path="/teacher/courses/:id/assignments" element={<ManageAssignments />} />
      <Route path="/teacher/assignments/:id/grade" element={<GradeSubmissions />} />
      <Route path="/teacher/quizzes/:id/results" element={<QuizResults />} />
      <Route path="/teacher/assignments" element={<TeacherAssignments />} />
    </Route>

    {/* ================= ADMIN ROUTES ================= */}
    <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/users" element={<AdminUserManagement />} />
      <Route path="/admin/categories" element={<AdminCategoryManagement />} />
      <Route path="/admin/courses" element={<AdminCourseManagement />} />
    </Route>

    {/* ================= 404 CATCH-ALL ================= */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const AppShell: React.FC = () => {
  const { user, isAuthenticated } = useAuth();

  if (isAuthenticated && user) {
    return (
      <SidebarLayout>
        <AppRoutes />
      </SidebarLayout>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
      {/* Thanh điều hướng Navbar toàn cục */}
      <Navbar />

      {/* Khu vực nội dung chính */}
      <main className="flex-1">
        <AppRoutes />
      </main>

      {/* Footer chân trang */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4">
          © {currentYear} LopHocOnline. Hệ thống giáo dục trực tuyến xây dựng với React, TypeScript & Tailwind CSS.
        </div>
      </footer>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
