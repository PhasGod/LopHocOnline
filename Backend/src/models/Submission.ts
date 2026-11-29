import mongoose, { Schema, Model } from 'mongoose';
import { ISubmissionDocument } from '../types';

const submissionSchema = new Schema<ISubmissionDocument>(
  {
    assignment: {
      type: Schema.Types.ObjectId,
      ref: 'Assignment',
      required: [true, 'Vui lòng chỉ định bài tập']
    },
    student: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vui lòng chỉ định học viên nộp bài']
    },
    fileUrl: {
      type: String,
      trim: true
    },
    textContent: {
      type: String,
      trim: true
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    isLate: {
      type: Boolean,
      default: false
    },
    grade: {
      type: Number,
      min: [0, 'Điểm số không thể nhỏ hơn 0']
    },
    feedback: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

submissionSchema.index({ assignment: 1, student: 1 });

const Submission: Model<ISubmissionDocument> = mongoose.model<ISubmissionDocument>('Submission', submissionSchema);

export default Submission;
