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
  courseCount?: number;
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

export type VisibilityStatus = 'public' | 'private';

// Interface Bài tập (Assignment)
export interface Assignment {
  _id: string;
  course: Pick<Course, '_id' | 'title'> | Course | string;
  title: string;
  instructions?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  dueDate: string;
  maxScore: number;
  passingScore?: number;
  isOpen?: boolean;
  allowLateSubmission?: boolean;
  visibility?: VisibilityStatus;
  submissionCount?: number;
  gradedCount?: number;
  ungradedCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type QuizQuestionType = 'single_choice' | 'multiple_choice';

export interface QuizOption {
  _id?: string;
  text: string;
  isCorrect?: boolean;
}

export interface QuizQuestion {
  _id?: string;
  questionText: string;
  type: QuizQuestionType;
  options: QuizOption[];
  points: number;
  explanation?: string;
}

export interface Quiz {
  _id: string;
  course: Pick<Course, '_id' | 'title'> | Course | string;
  title: string;
  description?: string;
  dueDate?: string | null;
  timeLimitMinutes?: number | null;
  maxAttempts: number;
  maxScore: number;
  passingScore?: number;
  isOpen: boolean;
  visibility: VisibilityStatus;
  questions: QuizQuestion[];
  questionsCount?: number;
  attemptCount?: number;
  uniqueStudentsCount?: number;
  myAttemptsCount?: number;
  myBestScore?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface QuizAnswerRecord {
  questionId: string;
  selectedOptionIds: string[];
  isCorrect: boolean;
  pointsEarned: number;
}

export interface QuizAttempt {
  _id: string;
  quiz: Quiz | string;
  student: Pick<User, '_id' | 'name' | 'email' | 'avatar'> | User | string;
  answers: QuizAnswerRecord[];
  score: number;
  maxScore: number;
  startedAt?: string;
  submittedAt: string;
  isAutoSubmitted?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type EnrollmentStatus = 'in_progress' | 'completed';
export type EnrollmentApprovalStatus = 'pending' | 'approved';

export interface CourseProgressSummary {
  progressPercent: number;
  completedMaterialsCount: number;
  totalMaterialsCount: number;
  passedAssignmentsCount: number;
  totalAssignmentsCount: number;
  status: EnrollmentStatus;
  completedAt: string | null;
  averageScore10: number | null;
  gpa4: number | null;
  letterGrade: string | null;
  gradedAssignmentsCount: number;
}

// Interface Đăng ký khóa học (Enrollment)
export interface Enrollment {
  _id: string;
  student: Pick<User, '_id' | 'name' | 'email' | 'avatar' | 'isBlocked'> | User | string;
  course: Course | string;
  approvalStatus?: EnrollmentApprovalStatus;
  enrolledAt: string;
  completedMaterials?: string[];
  status?: EnrollmentStatus;
  completedAt?: string | null;
  progress?: CourseProgressSummary;
  createdAt?: string;
  updatedAt?: string;
}

export interface CourseDetailMeta {
  isEnrolled: boolean;
  approvalStatus?: EnrollmentApprovalStatus | null;
  canAccessContent: boolean;
  totalMaterialsCount: number;
  enrollment: Enrollment | null;
}

export interface CourseDetailPayload {
  course: Course;
  meta: CourseDetailMeta;
}

// Interface Bài nộp (Submission)
export interface Submission {
  _id: string;
  assignment: Assignment | string;
  student: Pick<User, '_id' | 'name' | 'email' | 'avatar'> | User | string;
  fileUrl?: string;
  textContent?: string;
  submittedAt: string;
  isLate?: boolean;
  grade?: number;
  feedback?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentOverviewTaskItem {
  id: string;
  kind: 'assignment' | 'quiz';
  title: string;
  courseId: string;
  courseTitle: string;
  dueDate: string | null;
  isOpen: boolean;
  status: 'passed' | 'graded_failed' | 'submitted' | 'pending' | 'overdue';
  score: number | null;
  maxScore: number;
}

export interface StudentRecentGradeItem {
  id: string;
  kind: 'assignment' | 'quiz';
  title: string;
  courseId: string;
  courseTitle: string;
  score: number;
  maxScore: number;
  passed: boolean;
  gradedAt: string;
}

export interface StudentOverviewPayload {
  enrollments: Enrollment[];
  pendingEnrollments?: Enrollment[];
  calendarEvents: StudentOverviewTaskItem[];
  todoItems: StudentOverviewTaskItem[];
  recentGrades: StudentRecentGradeItem[];
}

export interface AdminCourseSummary extends Course {
  approvedStudentsCount: number;
  pendingStudentsCount: number;
  materialsCount: number;
  assignmentsCount: number;
  quizzesCount: number;
}

export interface AdminStats {
  users: {
    total: number;
    students: number;
    teachers: number;
    admins: number;
    blocked: number;
  };
  courses: number;
  categories: number;
  enrollments: {
    approved: number;
    pending: number;
  };
  assessments: {
    assignments: number;
    quizzes: number;
  };
  recentUsers: User[];
  recentCourses: Course[];
}

// Cấu trúc Response chung từ Backend
export interface ApiResponse<T = unknown, M = unknown> {
  status?: string;
  success?: boolean;
  count?: number;
  data: T;
  meta?: M;
  message?: string;
  error?: string;
}
