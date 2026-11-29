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
    attachmentUrl: {
      type: String,
      trim: true
    },
    attachmentName: {
      type: String,
      trim: true
    },
    dueDate: {
      type: Date,
      required: [true, 'Vui lòng thiết lập hạn nộp bài tập']
    },
    maxScore: {
      type: Number,
      default: 10,
      min: [0, 'Điểm tối đa không thể nhỏ hơn 0']
    },
    passingScore: {
      type: Number,
      min: [0, 'Điểm đạt tối thiểu không thể nhỏ hơn 0']
    },
    isOpen: {
      type: Boolean,
      default: true
    },
    allowLateSubmission: {
      type: Boolean,
      default: true
    },
    visibility: {
      type: String,
      enum: {
        values: ['public', 'private'],
        message: 'Trạng thái hiển thị phải là public hoặc private'
      },
      default: 'private'
    }
  },
  {
    timestamps: true
  }
);

const Assignment: Model<IAssignmentDocument> = mongoose.model<IAssignmentDocument>('Assignment', assignmentSchema);

export default Assignment;
