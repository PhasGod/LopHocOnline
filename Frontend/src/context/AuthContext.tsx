import React, { useState, useEffect, type ReactNode } from 'react';
import axiosClient from '../api/axiosClient';
import type { User, Role, AuthResponse, UserResponse } from '../types';
import { AuthContext, type AuthContextType } from './authContextDef';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      try {
        return JSON.parse(savedUser) as User;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('token');
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Khôi phục phiên đăng nhập từ localStorage và xác thực với /api/auth/me
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      const savedToken = localStorage.getItem('token');
      if (!savedToken) {
        if (isMounted) {
          setUser(null);
          setToken(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const response = await axiosClient.get<UserResponse>('/auth/me');
        if (isMounted && response.data?.data) {
          setUser(response.data.data);
          setToken(savedToken);
          localStorage.setItem('user', JSON.stringify(response.data.data));
        }
      } catch {
        if (isMounted) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
          setToken(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // Hàm Đăng nhập
  const login = async (email: string, password: string): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await axiosClient.post<AuthResponse>('/auth/login', {
        email,
        password,
      });

      const { data } = response.data;
      const newToken = data.token;

      // Lưu token vào storage
      localStorage.setItem('token', newToken);
      setToken(newToken);

      // Thiết lập thông tin người dùng ban đầu từ kết quả Auth
      const currentUser: User = {
        _id: data._id,
        name: data.name,
        email: data.email,
        role: data.role,
        isBlocked: false,
        createdAt: new Date().toISOString(),
      };

      setUser(currentUser);
      localStorage.setItem('user', JSON.stringify(currentUser));

      // Gọi đồng thời /auth/me để cập nhật đầy đủ thông tin nhất từ DB
      try {
        const meResponse = await axiosClient.get<UserResponse>('/auth/me');
        if (meResponse.data && meResponse.data.data) {
          setUser(meResponse.data.data);
          localStorage.setItem('user', JSON.stringify(meResponse.data.data));
        }
      } catch {
        // Giữ thông tin từ auth/login nếu gọi /me gặp sự cố tạm thời
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Hàm Đăng ký
  const register = async (
    name: string,
    email: string,
    password: string,
    role: Role
  ): Promise<void> => {
    setIsLoading(true);
    try {
      const response = await axiosClient.post<AuthResponse>('/auth/register', {
        name,
        email,
        password,
        role,
      });

      const { data } = response.data;
      const newToken = data.token;

      localStorage.setItem('token', newToken);
      setToken(newToken);

      const currentUser: User = {
        _id: data._id,
        name: data.name,
        email: data.email,
        role: data.role,
        isBlocked: false,
        createdAt: new Date().toISOString(),
      };

      setUser(currentUser);
      localStorage.setItem('user', JSON.stringify(currentUser));
    } finally {
      setIsLoading(false);
    }
  };

  // Hàm Đăng xuất
  const logout = (): void => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  // Cập nhật thông tin người dùng hiện tại trong session sau khi sửa hồ sơ
  const updateUserSession = (updatedUser: User): void => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    isLoading,
    login,
    register,
    logout,
    updateUserSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
