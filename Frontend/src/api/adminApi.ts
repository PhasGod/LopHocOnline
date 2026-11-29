import axiosClient from './axiosClient';
import type {
  User,
  Category,
  Enrollment,
  AdminStats,
  AdminCourseSummary,
  ApiResponse,
  Role,
} from '../types';

export interface CreateCategoryData {
  name: string;
  description?: string;
}

export interface UpdateCategoryData {
  name?: string;
  description?: string;
}

export interface GetAllUsersParams {
  role?: Role | string;
  status?: string;
  search?: string;
  keyword?: string;
}

export interface CreateUserByAdminData {
  name: string;
  email: string;
  password: string;
  role: Role;
}

export interface UpdateUserByAdminData {
  name?: string;
  role?: Role;
  password?: string;
  isBlocked?: boolean;
}

/**
 * Service API dành riêng cho Quản trị viên (Admin)
 */
export const adminApi = {
  /**
   * Thống kê tổng quan hệ thống
   * GET /api/admin/stats
   */
  getStats: async (): Promise<AdminStats> => {
    const response = await axiosClient.get<ApiResponse<AdminStats>>('/admin/stats');
    return response.data.data;
  },

  /**
   * Lấy danh sách người dùng trong hệ thống
   * GET /api/admin/users
   */
  getAllUsers: async (params?: GetAllUsersParams): Promise<User[]> => {
    const queryParams = new URLSearchParams();
    if (params?.role && params.role !== 'all') {
      queryParams.append('role', params.role);
    }
    if (params?.status && params.status !== 'all') {
      queryParams.append('status', params.status);
    }
    if (params?.search && params.search.trim() !== '') {
      queryParams.append('search', params.search.trim());
    }

    const queryString = queryParams.toString();
    const url = queryString ? `/admin/users?${queryString}` : '/admin/users';
    const response = await axiosClient.get<ApiResponse<User[]>>(url);
    return response.data?.data || [];
  },

  /**
   * Tạo tài khoản người dùng mới
   * POST /api/admin/users
   */
  createUser: async (data: CreateUserByAdminData): Promise<User> => {
    const response = await axiosClient.post<ApiResponse<User>>('/admin/users', data);
    return response.data.data;
  },

  /**
   * Cập nhật thông tin / vai trò / đặt lại mật khẩu người dùng
   * PUT /api/admin/users/:id
   */
  updateUser: async (
    userId: string,
    data: UpdateUserByAdminData
  ): Promise<User> => {
    const response = await axiosClient.put<ApiResponse<User>>(
      `/admin/users/${userId}`,
      data
    );
    return response.data.data;
  },

  /**
   * Xóa tài khoản người dùng
   * DELETE /api/admin/users/:id
   */
  deleteUser: async (userId: string): Promise<void> => {
    await axiosClient.delete(`/admin/users/${userId}`);
  },

  /**
   * Khóa hoặc mở khóa tài khoản người dùng
   * PATCH /api/admin/users/:id/block
   */
  toggleBlockUser: async (
    userId: string
  ): Promise<{ _id: string; name: string; email: string; role: Role; isBlocked: boolean }> => {
    const response = await axiosClient.patch<
      ApiResponse<{ _id: string; name: string; email: string; role: Role; isBlocked: boolean }>
    >(`/admin/users/${userId}/block`);
    return response.data.data;
  },

  /**
   * Lấy danh sách toàn bộ danh mục khóa học
   * GET /api/admin/categories
   */
  getCategories: async (): Promise<Category[]> => {
    const response = await axiosClient.get<ApiResponse<Category[]>>('/admin/categories');
    return response.data?.data || [];
  },

  /**
   * Tạo danh mục mới
   * POST /api/admin/categories
   */
  createCategory: async (data: CreateCategoryData): Promise<Category> => {
    const response = await axiosClient.post<ApiResponse<Category>>('/admin/categories', data);
    return response.data.data;
  },

  /**
   * Cập nhật danh mục
   * PUT /api/admin/categories/:id
   */
  updateCategory: async (id: string, data: UpdateCategoryData): Promise<Category> => {
    const response = await axiosClient.put<ApiResponse<Category>>(`/admin/categories/${id}`, data);
    return response.data.data;
  },

  /**
   * Xóa danh mục khóa học
   * DELETE /api/admin/categories/:id
   */
  deleteCategory: async (id: string): Promise<void> => {
    await axiosClient.delete(`/admin/categories/${id}`);
  },

  /**
   * Lấy danh sách khóa học kèm thống kê cho Admin
   * GET /api/admin/courses
   */
  getCourses: async (search?: string, category?: string): Promise<AdminCourseSummary[]> => {
    const params = new URLSearchParams();
    if (search && search.trim()) params.append('search', search.trim());
    if (category && category !== 'all') params.append('category', category);
    const qs = params.toString();
    const response = await axiosClient.get<ApiResponse<AdminCourseSummary[]>>(
      qs ? `/admin/courses?${qs}` : '/admin/courses'
    );
    return response.data?.data || [];
  },

  /**
   * Admin cập nhật thông tin khóa học / chuyển giảng viên phụ trách
   * PUT /api/admin/courses/:id
   */
  updateCourse: async (
    courseId: string,
    data: { title?: string; description?: string; category?: string; teacher?: string }
  ): Promise<AdminCourseSummary> => {
    const response = await axiosClient.put<ApiResponse<AdminCourseSummary>>(
      `/admin/courses/${courseId}`,
      data
    );
    return response.data.data;
  },

  /**
   * Admin xóa khóa học
   * DELETE /api/courses/:id
   */
  deleteCourse: async (courseId: string): Promise<void> => {
    await axiosClient.delete(`/courses/${courseId}`);
  },

  /**
   * Lấy danh sách ghi danh theo trạng thái hoặc khóa học
   * GET /api/admin/enrollments
   */
  getEnrollments: async (params?: {
    status?: 'pending' | 'approved';
    courseId?: string;
  }): Promise<Enrollment[]> => {
    const q = new URLSearchParams();
    if (params?.status) q.append('status', params.status);
    if (params?.courseId) q.append('courseId', params.courseId);
    const qs = q.toString();
    const response = await axiosClient.get<ApiResponse<Enrollment[]>>(
      qs ? `/admin/enrollments?${qs}` : '/admin/enrollments'
    );
    return response.data?.data || [];
  },

  /**
   * Admin thêm trực tiếp học viên vào khóa học (duyệt ngay)
   * POST /api/admin/courses/:courseId/enrollments
   */
  enrollStudent: async (
    courseId: string,
    payload: { studentId?: string; email?: string }
  ): Promise<Enrollment> => {
    const response = await axiosClient.post<ApiResponse<Enrollment>>(
      `/admin/courses/${courseId}/enrollments`,
      payload
    );
    return response.data.data;
  },

  /**
   * Admin duyệt yêu cầu ghi danh đang chờ
   * PATCH /api/admin/enrollments/:id/approve
   */
  approveEnrollment: async (enrollmentId: string): Promise<Enrollment> => {
    const response = await axiosClient.patch<ApiResponse<Enrollment>>(
      `/admin/enrollments/${enrollmentId}/approve`
    );
    return response.data.data;
  },

  /**
   * Admin từ chối hoặc hủy ghi danh học viên
   * DELETE /api/admin/enrollments/:id
   */
  removeEnrollment: async (enrollmentId: string): Promise<void> => {
    await axiosClient.delete(`/admin/enrollments/${enrollmentId}`);
  },
};

export default adminApi;
