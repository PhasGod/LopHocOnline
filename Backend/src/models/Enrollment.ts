import mongoose, { Schema, Model } from 'mongoose';
import { IEnrollmentDocument } from '../types';

const enrollmentSchema = new Schema<IEnrollmentDocument>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vui lòng chỉ định học viên']
    },
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Vui lòng chỉ định khóa học']
    },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved'],
      default: 'pending'
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    completedMaterials: [
      {
        type: Schema.Types.ObjectId
      }
    ],
    status: {
      type: String,
      enum: ['in_progress', 'completed'],
      default: 'in_progress'
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Thiết lập compound index unique cho { student: 1, course: 1 }
// Đảm bảo mỗi học viên chỉ có thể đăng ký 1 khóa học một lần duy nhất
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

const Enrollment: Model<IEnrollmentDocument> = mongoose.model<IEnrollmentDocument>('Enrollment', enrollmentSchema);

export default Enrollment;
