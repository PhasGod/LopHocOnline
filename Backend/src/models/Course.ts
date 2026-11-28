import mongoose, { Schema, Model } from 'mongoose';
import { ICourseDocument, IMaterial } from '../types';

// Schema phụ cho tài liệu học tập trong khóa học
const materialSchema = new Schema<IMaterial>({
  title: {
    type: String,
    required: [true, 'Vui lòng nhập tiêu đề tài liệu'],
    trim: true
  },
  type: {
    type: String,
    required: [true, 'Vui lòng chọn loại tài liệu'],
    enum: {
      values: ['pdf', 'video_link', 'reading'],
      message: 'Loại tài liệu phải là một trong: pdf, video_link, reading'
    }
  },
  contentUrl: {
    type: String,
    trim: true
  },
  body: {
    type: String
  }
});

const courseSchema = new Schema<ICourseDocument>(
  {
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tên khóa học'],
      trim: true,
      maxlength: [200, 'Tên khóa học không được vượt quá 200 ký tự']
    },
    description: {
      type: String,
      required: [true, 'Vui lòng nhập mô tả khóa học'],
      trim: true
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Vui lòng chọn danh mục cho khóa học']
    },
    teacher: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Khóa học phải có giảng viên phụ trách']
    },
    materials: [materialSchema]
  },
  {
    timestamps: true
  }
);

const Course: Model<ICourseDocument> = mongoose.model<ICourseDocument>('Course', courseSchema);

export default Course;
