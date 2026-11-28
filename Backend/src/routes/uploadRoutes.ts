import { Router, Request, Response, NextFunction } from 'express';
import { uploadPdf } from '../middlewares/uploadMiddleware';
import { protect } from '../middlewares/auth';
import ErrorResponse from '../utils/errorResponse';

const router = Router();

// Hỗ trợ cả field name 'file' và 'pdf' từ multipart/form-data
const uploadPdfMiddleware = uploadPdf.fields([
  { name: 'file', maxCount: 1 },
  { name: 'pdf', maxCount: 1 }
]);

/**
 * @desc    Tải lên tệp PDF tĩnh
 * @route   POST /api/upload/pdf
 * @access  Private (Đăng nhập)
 */
router.post(
  '/pdf',
  protect,
  (req: Request, res: Response, next: NextFunction) => {
    uploadPdfMiddleware(req, res, (err) => {
      if (err) {
        return next(err);
      }
      next();
    });
  },
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      let uploadedFile: Express.Multer.File | undefined;

      if (req.files && typeof req.files === 'object') {
        const filesObj = req.files as Record<string, Express.Multer.File[]>;
        if (filesObj['file'] && filesObj['file'].length > 0) {
          uploadedFile = filesObj['file'][0];
        } else if (filesObj['pdf'] && filesObj['pdf'].length > 0) {
          uploadedFile = filesObj['pdf'][0];
        }
      } else if (req.file) {
        uploadedFile = req.file;
      }

      if (!uploadedFile) {
        return next(
          new ErrorResponse(
            'Vui lòng đính kèm tệp PDF trong form-data với tên trường là "file" hoặc "pdf"',
            400
          )
        );
      }

      // Xây dựng đường dẫn URL tĩnh tới tệp vừa upload
      const protocol = req.protocol;
      const host = req.get('host');
      const fileUrl = `${protocol}://${host}/uploads/${uploadedFile.filename}`;

      res.status(200).json({
        success: true,
        message: 'Upload file PDF thành công',
        fileUrl,
        data: {
          filename: uploadedFile.filename,
          originalname: uploadedFile.originalname,
          mimetype: uploadedFile.mimetype,
          size: uploadedFile.size,
          fileUrl
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
