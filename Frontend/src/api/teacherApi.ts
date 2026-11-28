import axiosClient from './axiosClient';
import type {
  Course,
  Assignment,
  Submission,
  Enrollment,
  Material,
  Category,
  ApiResponse,
} from '../types';

export interface CreateCourseData {
  title: string;
  description: string;
  category: string;
  materials?: Material[];
}

export interface UpdateCourseData {
  title?: string;
  description?: string;
  category?: string;
  materials?: Material[];
}

export interface CreateMaterialData {
  title: string;
  type: 'pdf' | 'video_link' | 'reading';
  contentUrl?: string;
  body?: string;
}

export interface CreateAssignmentData {
  title: string;
  instructions?: string;
  dueDate: string;
  maxScore?: number;
}

export interface GradeSubmissionData {
  grade: number;
  feedback?: string;
}

/**
 * Service API dành riêng cho Giảng viên (Teacher)
 */
export const teacherApi = {
  /**
   * Lấy các khóa học do giảng viên này tạo (GET /api/courses với filter teacher)
   */
  getMyCourses: async (teacherId?: string): Promise<Course[]> => {
    // Nếu có teacherId, thêm query param teacher
    const url = teacherId ? `/courses?teacher=${teacherId}` : '/courses';
    const response = await axiosClient.get<ApiResponse<Course[]>>(url);
    const courses = response.data?.data || [];

    // Nếu không truyền teacherId vào query hoặc backend trả tất cả, filter client-side an toàn
    if (teacherId) {
      return courses.filter((c) => {
        if (!c.teacher) return false;
        if (typeof c.teacher === 'string') return c.teacher === teacherId;
        return c.teacher._id === teacherId;
      });
    }

    return courses;
  },

  /**
   * Lấy chi tiết khóa học theo ID
   * GET /api/courses/:id
   */
  getCourseById: async (id: string): Promise<Course> => {
    const response = await axiosClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return response.data.data;
  },

  /**
   * Tạo khóa học mới
   * POST /api/courses
   */
  createCourse: async (data: CreateCourseData): Promise<Course> => {
    const response = await axiosClient.post<ApiResponse<Course>>('/courses', data);
    return response.data.data;
  },

  /**
   * Cập nhật thông tin khóa học
   * PUT /api/courses/:id
   */
  updateCourse: async (id: string, data: UpdateCourseData): Promise<Course> => {
    const response = await axiosClient.put<ApiResponse<Course>>(`/courses/${id}`, data);
    return response.data.data;
  },

  /**
   * Xóa khóa học
   * DELETE /api/courses/:id
   */
  deleteCourse: async (id: string): Promise<void> => {
    await axiosClient.delete(`/courses/${id}`);
  },

  /**
   * Thêm tài liệu mới vào khóa học
   * POST /api/courses/:id/materials
   */
  addMaterial: async (courseId: string, materialData: CreateMaterialData): Promise<Course> => {
    const response = await axiosClient.post<ApiResponse<Course>>(
      `/courses/${courseId}/materials`,
      materialData
    );
    return response.data.data;
  },

  /**
   * Tạo bài tập mới cho khóa học
   * POST /api/assignments/course/:courseId
   */
  createAssignment: async (
    courseId: string,
    data: CreateAssignmentData
  ): Promise<Assignment> => {
    const response = await axiosClient.post<ApiResponse<Assignment>>(
      `/assignments/course/${courseId}`,
      data
    );
    return response.data.data;
  },

  /**
   * Lấy danh sách bài tập của một khóa học
   * GET /api/assignments/course/:courseId
   */
  getAssignmentsByCourse: async (courseId: string): Promise<Assignment[]> => {
    const response = await axiosClient.get<ApiResponse<Assignment[]>>(
      `/assignments/course/${courseId}`
    );
    return response.data?.data || [];
  },

  /**
   * Lấy chi tiết bài tập theo ID
   * GET /api/assignments/:id
   */
  getAssignmentById: async (assignmentId: string): Promise<Assignment> => {
    const response = await axiosClient.get<ApiResponse<Assignment>>(
      `/assignments/${assignmentId}`
    );
    return response.data.data;
  },

  /**
   * Lấy danh sách bài nộp của sinh viên cho bài tập
   * GET /api/assignments/:assignmentId/submissions
   */
  getSubmissions: async (assignmentId: string): Promise<Submission[]> => {
    const response = await axiosClient.get<ApiResponse<Submission[]>>(
      `/assignments/${assignmentId}/submissions`
    );
    return response.data?.data || [];
  },

  /**
   * Chấm điểm và phản hồi bài nộp của sinh viên
   * PUT /api/assignments/submissions/:submissionId/grade
   */
  gradeSubmission: async (
    submissionId: string,
    gradeData: GradeSubmissionData
  ): Promise<Submission> => {
    const response = await axiosClient.put<ApiResponse<Submission>>(
      `/assignments/submissions/${submissionId}/grade`,
      gradeData
    );
    return response.data.data;
  },

  /**
   * Xem danh sách sinh viên đã ghi danh vào khóa học
   * GET /api/enrollments/course/:courseId/students (hoặc /api/courses/:id/students)
   */
  getCourseStudents: async (courseId: string): Promise<Enrollment[]> => {
    try {
      const response = await axiosClient.get<ApiResponse<Enrollment[]>>(
        `/enrollments/course/${courseId}/students`
      );
      return response.data?.data || [];
    } catch {
      // Fallback về GET /api/courses/:id/students
      const response = await axiosClient.get<ApiResponse<Enrollment[]>>(
        `/courses/${courseId}/students`
      );
      return response.data?.data || [];
    }
  },

  /**
   * Lấy danh sách danh mục để chọn khi tạo/sửa khóa học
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

export default teacherApi;
