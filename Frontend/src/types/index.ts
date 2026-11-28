// Định nghĩa vai trò trong hệ thống
export type Role = 'admin' | 'teacher' | 'student';

// Interface người dùng
export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  isBlocked: boolean;
  avatar?: string;
  createdAt: string;
  updatedAt?: string;
}

// Interface phản hồi xác thực từ API (/api/auth/login, /api/auth/register)
export interface AuthResponse {
  status: string;
  data: {
    _id: string;
    name: string;
    email: string;
    role: Role;
    token: string;
  };
  message?: string;
}

// Interface phản hồi thông tin cá nhân (/api/auth/me)
export interface UserResponse {
  status?: string;
  success?: boolean;
  data: User;
  message?: string;
}

// DTO đăng nhập
export interface LoginCredentials {
  email: string;
  password: string;
}

// DTO đăng ký
export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  role: Role;
}

// Interface Danh mục khóa học (Category)
export interface Category {
  _id: string;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Loại tài liệu khóa học
export type MaterialType = 'pdf' | 'video_link' | 'reading';

// Interface Tài liệu khóa học
export interface Material {
  _id?: string;
  title: string;
  type: MaterialType;
  contentUrl?: string;
  body?: string;
}

// Interface Khóa học (Course)
export interface Course {
  _id: string;
  title: string;
  description: string;
  category: Category | string;
  teacher: Pick<User, '_id' | 'name' | 'email'> | User | string;
  materials: Material[];
  createdAt?: string;
  updatedAt?: string;
}

// Interface Bài tập (Assignment)
export interface Assignment {
  _id: string;
  course: Pick<Course, '_id' | 'title'> | Course | string;
  title: string;
  instructions?: string;
  dueDate: string;
  maxScore: number;
  createdAt?: string;
  updatedAt?: string;
}

// Interface Đăng ký khóa học (Enrollment)
export interface Enrollment {
  _id: string;
  student: Pick<User, '_id' | 'name' | 'email'> | User | string;
  course: Course | string;
  enrolledAt: string;
  createdAt?: string;
  updatedAt?: string;
}

// Interface Bài nộp (Submission)
export interface Submission {
  _id: string;
  assignment: Assignment | string;
  student: Pick<User, '_id' | 'name' | 'email' | 'avatar'> | User | string;
  fileUrl?: string;
  textContent?: string;
  submittedAt: string;
  grade?: number;
  feedback?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Cấu trúc Response chung từ Backend
export interface ApiResponse<T = unknown> {
  status?: string;
  success?: boolean;
  count?: number;
  data: T;
  message?: string;
  error?: string;
}
