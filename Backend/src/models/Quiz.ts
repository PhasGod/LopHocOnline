import mongoose, { Schema, Model } from 'mongoose';
import { IQuizDocument, IQuizOption, IQuizQuestion } from '../types';

const quizOptionSchema = new Schema<IQuizOption>({
  text: {
    type: String,
    required: [true, 'Vui lòng nhập nội dung đáp án'],
    trim: true
  },
  isCorrect: {
    type: Boolean,
    default: false
  }
});

const quizQuestionSchema = new Schema<IQuizQuestion>({
  questionText: {
    type: String,
    required: [true, 'Vui lòng nhập nội dung câu hỏi'],
    trim: true
  },
  type: {
    type: String,
    enum: {
      values: ['single_choice', 'multiple_choice'],
      message: 'Loại câu hỏi phải là single_choice hoặc multiple_choice'
    },
    default: 'single_choice'
  },
  options: {
    type: [quizOptionSchema],
    validate: {
      validator: (arr: IQuizOption[]) => Array.isArray(arr) && arr.length >= 2,
      message: 'Mỗi câu hỏi phải có ít nhất 2 lựa chọn'
    }
  },
  points: {
    type: Number,
    required: [true, 'Vui lòng nhập điểm cho câu hỏi'],
    min: [0.25, 'Điểm mỗi câu hỏi phải lớn hơn 0']
  },
  explanation: {
    type: String,
    trim: true
  }
});

const quizSchema = new Schema<IQuizDocument>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Vui lòng chọn khóa học cho bài Quiz']
    },
    title: {
      type: String,
      required: [true, 'Vui lòng nhập tiêu đề Quiz'],
      trim: true,
      maxlength: [200, 'Tiêu đề Quiz không được vượt quá 200 ký tự']
    },
    description: {
      type: String,
      trim: true
    },
    dueDate: {
      type: Date,
      default: null
    },
    timeLimitMinutes: {
      type: Number,
      default: null,
      min: [1, 'Thời gian làm bài tối thiểu là 1 phút']
    },
    maxAttempts: {
      type: Number,
      default: 1,
      min: [1, 'Số lần làm tối đa phải ít nhất là 1']
    },
    maxScore: {
      type: Number,
      default: 0,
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
    visibility: {
      type: String,
      enum: {
        values: ['public', 'private'],
        message: 'Trạng thái hiển thị phải là public hoặc private'
      },
      default: 'private'
    },
    questions: {
      type: [quizQuestionSchema],
      validate: {
        validator: (arr: IQuizQuestion[]) => Array.isArray(arr) && arr.length >= 1,
        message: 'Bài Quiz phải có ít nhất 1 câu hỏi'
      }
    }
  },
  {
    timestamps: true
  }
);

const Quiz: Model<IQuizDocument> = mongoose.model<IQuizDocument>('Quiz', quizSchema);

export default Quiz;
