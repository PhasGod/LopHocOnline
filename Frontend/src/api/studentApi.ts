import axiosClient from './axiosClient';
import type {
  Course,
  Assignment,
  Enrollment,
  Submission,
  Category,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  StudentOverviewPayload,
  ApiResponse,
  CourseDetailMeta,
  CourseDetailPayload,
} from '../types';

/**
 * Service API dành riêng cho Học viên (Student)
 */
export const studentApi = {
  /**
   * Lấy danh sách tất cả khóa học với tìm kiếm và lọc theo danh mục
   * GET /api/courses
   */
  getCourses: async (search?: string, categoryId?: string): Promise<Course[]> => {
    const params = new URLSearchParams();
    if (search && search.trim() !== '') {
      params.append('search', search.trim());
    }
    if (categoryId && categoryId.trim() !== '' && categoryId !== 'all') {
      params.append('category', categoryId.trim());
    }

    const queryString = params.toString();
    const url = queryString ? `/courses?${queryString}` : '/courses';
    const response = await axiosClient.get<ApiResponse<Course[]>>(url);
    return response.data?.data || [];
  },

  /**
   * Lấy thông tin chi tiết một khóa học theo ID (bao gồm danh sách tài liệu materials)
   * GET /api/courses/:id
   */
  getCourseById: async (courseId: string): Promise<Course> => {
    const response = await axiosClient.get<ApiResponse<Course>>(`/courses/${courseId}`);
    return response.data.data;
  },

  /**
   * Lấy chi tiết khóa học kèm trạng thái ghi danh & tiến độ học tập
   * GET /api/courses/:id
   */
  getCourseDetailWithAccess: async (courseId: string): Promise<CourseDetailPayload> => {
    const response = await axiosClient.get<ApiResponse<Course, CourseDetailMeta>>(
      `/courses/${courseId}`
    );
    const course = response.data.data;
    const meta: CourseDetailMeta = response.data.meta || {
      isEnrolled: false,
      canAccessContent: true,
      totalMaterialsCount: course.materials?.length || 0,
      enrollment: null,
    };
    return { course, meta };
  },

  /**
   * Đánh dấu hoàn thành / bỏ hoàn thành một bài học (material)
   * PATCH /api/enrollments/course/:courseId/materials/:materialId
   */
  toggleMaterialCompletion: async (
    courseId: string,
    materialId: string,
    completed?: boolean
  ): Promise<Enrollment> => {
    const response = await axiosClient.patch<ApiResponse<Enrollment>>(
      `/enrollments/course/${courseId}/materials/${materialId}`,
      typeof completed === 'boolean' ? { completed } : {}
    );
    return response.data.data;
  },

  /**
   * Sinh viên ghi danh vào khóa học
   * POST /api/enrollments/:courseId (hoặc fallback /api/enrollments)
   */
  enrollCourse: async (courseId: string): Promise<Enrollment> => {
    try {
      const response = await axiosClient.post<ApiResponse<Enrollment>>(
        `/enrollments/${courseId}`,
        { courseId }
      );
      return response.data.data;
    } catch {
      // Fallback nếu endpoint yêu cầu POST /api/enrollments với body
      const fallbackResponse = await axiosClient.post<ApiResponse<Enrollment>>(
        '/enrollments',
        { courseId }
      );
      return fallbackResponse.data.data;
    }
  },

  /**
   * Lấy dữ liệu tổng hợp cho Dashboard & Calendar của Học viên
   * GET /api/enrollments/student-overview
   */
  getStudentOverview: async (): Promise<StudentOverviewPayload> => {
    const response = await axiosClient.get<ApiResponse<StudentOverviewPayload>>(
      '/enrollments/student-overview'
    );
    return response.data.data;
  },

  /**
   * Lấy danh sách toàn bộ các khóa học mà sinh viên đang đăng nhập đã ghi danh
   * GET /api/enrollments/my-courses
   */
  getMyEnrolledCourses: async (): Promise<Enrollment[]> => {
    const response = await axiosClient.get<ApiResponse<Enrollment[]>>('/enrollments/my-courses');
    return response.data?.data || [];
  },

  /**
   * Lấy danh sách tất cả bài tập của một khóa học theo courseId
   * GET /api/assignments/course/:courseId
   */
  getAssignments: async (courseId: string): Promise<Assignment[]> => {
    const response = await axiosClient.get<ApiResponse<Assignment[]>>(
      `/assignments/course/${courseId}`
    );
    return response.data?.data || [];
  },

  /**
   * Sinh viên nộp bài tập (hỗ trợ tạo mới hoặc cập nhật bài nộp)
   * POST /api/assignments/:assignmentId/submit
   */
  submitAssignment: async (
    assignmentId: string,
    data: { textContent?: string; fileUrl?: string }
  ): Promise<Submission> => {
    const response = await axiosClient.post<ApiResponse<Submission>>(
      `/assignments/${assignmentId}/submit`,
      data
    );
    return response.data.data;
  },

  /**
   * Lấy thông tin bài nộp của chính mình để xem điểm và nhận xét
   * GET /api/assignments/:assignmentId/my-submission
   */
  getMySubmission: async (assignmentId: string): Promise<Submission | null> => {
    try {
      const response = await axiosClient.get<ApiResponse<Submission | null>>(
        `/assignments/${assignmentId}/my-submission`
      );
      return response.data?.data ?? null;
    } catch {
      return null;
    }
  },

  /**
   * Lấy chi tiết một bài tập theo assignmentId
   * GET /api/assignments/:id
   */
  getAssignmentById: async (assignmentId: string): Promise<Assignment> => {
    const response = await axiosClient.get<ApiResponse<Assignment>>(
      `/assignments/${assignmentId}`
    );
    return response.data.data;
  },

  /**
   * Lấy danh sách bài Quiz của khóa học
   * GET /api/quizzes/course/:courseId
   */
  getQuizzes: async (courseId: string): Promise<Quiz[]> => {
    const response = await axiosClient.get<ApiResponse<Quiz[]>>(
      `/quizzes/course/${courseId}`
    );
    return response.data?.data || [];
  },

  /**
   * Lấy chi tiết bài Quiz
   * GET /api/quizzes/:id
   */
  getQuizById: async (quizId: string): Promise<Quiz> => {
    const response = await axiosClient.get<ApiResponse<Quiz>>(`/quizzes/${quizId}`);
    return response.data.data;
  },

  /**
   * Nộp bài làm Quiz
   * POST /api/quizzes/:quizId/submit
   */
  submitQuiz: async (
    quizId: string,
    payload: {
      answers: Array<{ questionId: string; selectedOptionIds: string[] }>;
      startedAt?: string;
      isAutoSubmitted?: boolean;
    }
  ): Promise<{ attempt: QuizAttempt; questionsReview: QuizQuestion[] }> => {
    const response = await axiosClient.post<
      ApiResponse<{ attempt: QuizAttempt; questionsReview: QuizQuestion[] }>
    >(`/quizzes/${quizId}/submit`, payload);
    return response.data.data;
  },

  /**
   * Lấy lịch sử làm Quiz của bản thân
   * GET /api/quizzes/:quizId/my-attempts
   */
  getMyQuizAttempts: async (
    quizId: string
  ): Promise<{ attempts: QuizAttempt[]; questionsReview: QuizQuestion[] }> => {
    const response = await axiosClient.get<
      ApiResponse<{ attempts: QuizAttempt[]; questionsReview: QuizQuestion[] }>
    >(`/quizzes/${quizId}/my-attempts`);
    return response.data.data;
  },

  /**
   * Lấy danh sách danh mục khóa học để hiển thị bộ lọc
   * GET /api/courses/categories
   */
  getCategories: async (): Promise<Category[]> => {
    try {
      const response = await axiosClient.get<ApiResponse<Category[]>>('/courses/categories');
      return response.data?.data || [];
    } catch {
      return [];
    }
  },
};

export default studentApi;
