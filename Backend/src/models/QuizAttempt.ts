import mongoose, { Schema, Model } from 'mongoose';
import { IQuizAnswerRecord, IQuizAttemptDocument } from '../types';

const quizAnswerSchema = new Schema<IQuizAnswerRecord>(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      required: true
    },
    selectedOptionIds: [
      {
        type: Schema.Types.ObjectId
      }
    ],
    isCorrect: {
      type: Boolean,
      required: true,
      default: false
    },
    pointsEarned: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    }
  },
  { _id: false }
);

const quizAttemptSchema = new Schema<IQuizAttemptDocument>(
  {
    quiz: {
      type: Schema.Types.ObjectId,
      ref: 'Quiz',
      required: [true, 'Vui lòng chỉ định bài Quiz']
    },
    student: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vui lòng chỉ định học viên']
    },
    answers: {
      type: [quizAnswerSchema],
      default: []
    },
    score: {
      type: Number,
      required: true,
      min: 0
    },
    maxScore: {
      type: Number,
      required: true,
      min: 0
    },
    startedAt: {
      type: Date
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    isAutoSubmitted: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

quizAttemptSchema.index({ quiz: 1, student: 1 });

const QuizAttempt: Model<IQuizAttemptDocument> = mongoose.model<IQuizAttemptDocument>(
  'QuizAttempt',
  quizAttemptSchema
);

export default QuizAttempt;
