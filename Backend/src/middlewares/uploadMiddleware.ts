import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';
import ErrorResponse from '../utils/errorResponse';

// Đường dẫn lưu trữ thư mục uploads (nằm ở thư mục gốc của Backend)
const uploadDir = path.resolve(__dirname, '../../uploads');

// Tự động tạo thư mục uploads nếu chưa tồn tại
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Cấu hình storage lưu trữ trên đĩa cứng
const storage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req: Request, file: Express.Multer.File, cb) => {
    // Tạo tên tệp độc nhất: timestamp-random-tên_gốc
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 50);

    cb(null, `${baseName}-${uniqueSuffix}${ext}`);
  }
});

// Bộ lọc chỉ chấp nhận tệp định dạng PDF
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';

  if (isPdfMime || isPdfExt) {
    cb(null, true);
  } else {
    cb(new ErrorResponse('Chỉ chấp nhận tệp định dạng PDF (.pdf)!', 400));
  }
};

// Cấu hình Multer với giới hạn kích thước tối đa 20MB
export const uploadPdf = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024 // 20 MB
  }
});

export default uploadPdf;
