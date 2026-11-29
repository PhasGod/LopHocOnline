import axiosClient from './axiosClient';
import type { ApiResponse, User } from '../types';

export const authApi = {
  updateProfile: async (data: {
    name: string;
    avatar?: string;
  }): Promise<User> => {
    const response = await axiosClient.put<ApiResponse<User>>(
      '/auth/profile',
      data
    );
    return response.data.data;
  },

  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> => {
    await axiosClient.put('/auth/password', data);
  },
};

export default authApi;
