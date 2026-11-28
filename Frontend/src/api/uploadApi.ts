import axiosClient from './axiosClient';
import type { ApiResponse } from '../types';

export interface UploadResponseData {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
  fileUrl: string;
}

export interface UploadPdfResponse extends ApiResponse<UploadResponseData> {
  fileUrl?: string;
}

/**
 * Service tải lên tệp tin lên Backend
 */
export const uploadApi = {
  /**
   * Tải lên tệp PDF thật qua multipart/form-data
   * POST /api/upload/pdf
   * @param file Tệp PDF được chọn từ input
   * @returns Đường dẫn tĩnh fileUrl để lưu vào database
   */
  uploadPdf: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axiosClient.post<UploadPdfResponse>(
      '/upload/pdf',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    // Hỗ trợ cả response.data.fileUrl và response.data.data.fileUrl
    const fileUrl = response.data.fileUrl || response.data.data?.fileUrl;
    if (!fileUrl) {
      throw new Error('Máy chủ không trả về đường dẫn fileUrl');
    }

    return fileUrl;
  },
};

export default uploadApi;
