import { Types, HydratedDocument } from 'mongoose';

// Định nghĩa vai trò người dùng trong hệ thống
export type Role = 'student' | 'teacher' | 'admin';

// Định nghĩa loại tài liệu học tập
export type MaterialType = 'pdf' | 'video_link' | 'reading';

// Interface cho tài liệu học tập
export interface IMaterial {
  _id?: Types.ObjectId;
  title: string;
  type: MaterialType;
  contentUrl?: string;
  body?: string;
}

// 1. Interface cho Danh mục khóa học (Category)
export interface ICategory {
  name: string;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
export type ICategoryDocument = HydratedDocument<ICategory>;

// 2. Interface cho Người dùng (User)
export interface IUser {
  name: string;
  email: string;
  password?: string;
  role: Role;
  avatar?: string;
  isBlocked?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUserMethods {
  matchPassword(enteredPassword: string): Promise<boolean>;
}
export type IUserDocument = HydratedDocument<IUser, IUserMethods>;

// Mở rộng kiểu Request của Express để hỗ trợ req.user
declare global {
  namespace Express {
    interface Request {
      user?: IUserDocument;
    }
  }
}

// 3. Interface cho Khóa học (Course)
export interface ICourse {
  title: string;
  description: string;
  category: Types.ObjectId | ICategory;
  teacher: Types.ObjectId | IUser;
  materials: IMaterial[];
  createdAt?: Date;
  updatedAt?: Date;
}
export type ICourseDocument = HydratedDocument<ICourse>;

export type VisibilityStatus = 'public' | 'private';

// 4. Interface cho Bài tập (Assignment)
export interface IAssignment {
  course: Types.ObjectId | ICourse;
  title: string;
  instructions?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  dueDate: Date;
  maxScore: number;
  passingScore?: number;
  isOpen: boolean;
  allowLateSubmission: boolean;
  visibility: VisibilityStatus;
  createdAt?: Date;
  updatedAt?: Date;
}
export type IAssignmentDocument = HydratedDocument<IAssignment>;

export type QuizQuestionType = 'single_choice' | 'multiple_choice';

export interface IQuizOption {
  _id?: Types.ObjectId;
  text: string;
  isCorrect: boolean;
}

export interface IQuizQuestion {
  _id?: Types.ObjectId;
  questionText: string;
  type: QuizQuestionType;
  options: IQuizOption[];
  points: number;
  explanation?: string;
}

export interface IQuiz {
  course: Types.ObjectId | ICourse;
  title: string;
  description?: string;
  dueDate?: Date | null;
  timeLimitMinutes?: number | null;
  maxAttempts: number;
  maxScore: number;
  passingScore?: number;
  isOpen: boolean;
  visibility: VisibilityStatus;
  questions: IQuizQuestion[];
  createdAt?: Date;
  updatedAt?: Date;
}
export type IQuizDocument = HydratedDocument<IQuiz>;

export interface IQuizAnswerRecord {
  questionId: Types.ObjectId;
  selectedOptionIds: Types.ObjectId[];
  isCorrect: boolean;
  pointsEarned: number;
}

export interface IQuizAttempt {
  quiz: Types.ObjectId | IQuiz;
  student: Types.ObjectId | IUser;
  answers: IQuizAnswerRecord[];
  score: number;
  maxScore: number;
  startedAt?: Date;
  submittedAt: Date;
  isAutoSubmitted?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
export type IQuizAttemptDocument = HydratedDocument<IQuizAttempt>;

export type EnrollmentStatus = 'in_progress' | 'completed';
export type EnrollmentApprovalStatus = 'pending' | 'approved';

export interface ICourseProgressSummary {
  progressPercent: number;
  completedMaterialsCount: number;
  totalMaterialsCount: number;
  passedAssignmentsCount: number;
  totalAssignmentsCount: number;
  status: EnrollmentStatus;
  completedAt: Date | null;
  averageScore10: number | null;
  gpa4: number | null;
  letterGrade: string | null;
  gradedAssignmentsCount: number;
}

// 5. Interface cho Đăng ký khóa học (Enrollment)
export interface IEnrollment {
  student: Types.ObjectId | IUser;
  course: Types.ObjectId | ICourse;
  approvalStatus: EnrollmentApprovalStatus;
  enrolledAt: Date;
  completedMaterials: Types.ObjectId[];
  status: EnrollmentStatus;
  completedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
export type IEnrollmentDocument = HydratedDocument<IEnrollment>;

// 6. Interface cho Bài nộp (Submission)
export interface ISubmission {
  assignment: Types.ObjectId | IAssignment;
  student: Types.ObjectId | IUser;
  fileUrl?: string;
  textContent?: string;
  submittedAt: Date;
  isLate?: boolean;
  grade?: number;
  feedback?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
export type ISubmissionDocument = HydratedDocument<ISubmission>;
