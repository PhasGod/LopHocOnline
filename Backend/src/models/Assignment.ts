import mongoose, { Schema, Model } from 'mongoose';
import { IAssignmentDocument } from '../types';

const assignmentSchema = new Schema<IAssignmentDocument>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Vui lòng chọn khóa học cho bài tập']
    },
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề bài tập'],
      trim: true,
      maxlength: [200, 'Tiêu đề không được vượt quá 200 ký tự']
    },
    instructions: {
      type: String,
      trim: true
    },
    dueDate: {
      type: Date,
      required: [true, 'Vui lòng thiết lập hạn nộp bài tập']
    },
    maxScore: {
      type: Number,
      default: 100,
      min: [0, 'Điểm tối đa không thể nhỏ hơn 0']
    }
  },
  {
    timestamps: true
  }
);

const Assignment: Model<IAssignmentDocument> = mongoose.model<IAssignmentDocument>('Assignment', assignmentSchema);

export default Assignment;
