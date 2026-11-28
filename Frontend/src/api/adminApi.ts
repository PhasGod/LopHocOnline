import axiosClient from './axiosClient';
import type { User, Category, ApiResponse, Role } from '../types';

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
  search?: string;
  keyword?: string;
}

/**
 * Service API dành riêng cho Quản trị viên (Admin)
 */
export const adminApi = {
  /**
   * Lấy danh sách người dùng trong hệ thống
   * GET /api/admin/users
   */
  getAllUsers: async (params?: GetAllUsersParams): Promise<User[]> => {
    const queryParams = new URLSearchParams();
    if (params?.role && params.role !== 'all') {
      queryParams.append('role', params.role);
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
};

export default adminApi;
