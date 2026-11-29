import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import Quiz from '../models/Quiz';
import QuizAttempt from '../models/QuizAttempt';
import Course from '../models/Course';
import Enrollment from '../models/Enrollment';
import ErrorResponse from '../utils/errorResponse';
import { getEffectivePassingScore } from '../utils/gradeScale';
import {
  computeCourseProgressForEnrollments,
  syncEnrollmentProgress,
} from '../utils/progressHelper';
import {
  IQuizQuestion,
  IUserDocument,
  QuizQuestionType,
  VisibilityStatus,
} from '../types';

const ensureCourseQuizAccess = async (
  courseId: string,
  user: IUserDocument | undefined
): Promise<{
  allowed: boolean;
  isTeacherOrAdmin: boolean;
  error?: ErrorResponse;
}> => {
  if (!user) {
    return {
      allowed: false,
      isTeacherOrAdmin: false,
      error: new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401),
    };
  }

  const course = await Course.findById(courseId).select('teacher');
  if (!course) {
    return {
      allowed: false,
      isTeacherOrAdmin: false,
      error: new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404),
    };
  }

  const isAdmin = user.role === 'admin';
  const isTeacherOwner = course.teacher.toString() === user._id.toString();
  if (isAdmin || isTeacherOwner) {
    return { allowed: true, isTeacherOrAdmin: true };
  }

  const enrollment = await Enrollment.findOne({
    course: courseId,
    student: user._id,
    approvalStatus: { $ne: 'pending' },
  }).select('_id');

  if (!enrollment) {
    return {
      allowed: false,
      isTeacherOrAdmin: false,
      error: new ErrorResponse(
        'Bạn cần ghi danh vào khóa học này để xem bài Quiz',
        403
      ),
    };
  }

  return { allowed: true, isTeacherOrAdmin: false };
};

const resyncCourseEnrollments = async (courseId: string): Promise<void> => {
  const enrollments = await Enrollment.find({ course: courseId });
  if (enrollments.length > 0) {
    await computeCourseProgressForEnrollments(courseId, enrollments);
  }
};

interface RawQuestionInput {
  questionText?: unknown;
  type?: unknown;
  points?: unknown;
  explanation?: unknown;
  options?: Array<{ text?: unknown; isCorrect?: unknown }>;
}

const validateAndBuildQuestions = (
  rawQuestions: unknown
): { questions?: IQuizQuestion[]; maxScore?: number; error?: string } => {
  if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) {
    return { error: 'Bài Quiz phải có ít nhất 1 câu hỏi' };
  }

  const built: IQuizQuestion[] = [];
  let totalPoints = 0;

  for (let i = 0; i < rawQuestions.length; i++) {
    const q = rawQuestions[i] as RawQuestionInput;
    const questionText =
      typeof q?.questionText === 'string' ? q.questionText.trim() : '';
    if (!questionText) {
      return { error: `Câu hỏi số ${i + 1} chưa có nội dung` };
    }

    const qType: QuizQuestionType =
      q?.type === 'multiple_choice' ? 'multiple_choice' : 'single_choice';

    const points = Number(q?.points ?? 1);
    if (!Number.isFinite(points) || points <= 0) {
      return { error: `Điểm của câu hỏi số ${i + 1} phải lớn hơn 0` };
    }

    if (!Array.isArray(q?.options) || q.options.length < 2) {
      return { error: `Câu hỏi số ${i + 1} phải có ít nhất 2 lựa chọn` };
    }

    const builtOptions = [];
    let correctCount = 0;

    for (let j = 0; j < q.options.length; j++) {
      const opt = q.options[j];
      const optText = typeof opt?.text === 'string' ? opt.text.trim() : '';
      if (!optText) {
        return {
          error: `Lựa chọn ${j + 1} của câu hỏi số ${i + 1} không được để trống`,
        };
      }
      const isCorrect = Boolean(opt?.isCorrect);
      if (isCorrect) correctCount += 1;
      builtOptions.push({ text: optText, isCorrect });
    }

    if (qType === 'single_choice' && correctCount !== 1) {
      return {
        error: `Câu hỏi 1 đáp án (số ${i + 1}) phải có đúng 1 đáp án đúng`,
      };
    }

    if (qType === 'multiple_choice' && correctCount < 1) {
      return {
        error: `Câu hỏi nhiều đáp án (số ${i + 1}) phải có ít nhất 1 đáp án đúng`,
      };
    }

    totalPoints += points;
    built.push({
      questionText,
      type: qType,
      options: builtOptions,
      points: Math.round(points * 100) / 100,
      explanation:
        typeof q?.explanation === 'string' && q.explanation.trim()
          ? q.explanation.trim()
          : undefined,
    });
  }

  return {
    questions: built,
    maxScore: Math.round(totalPoints * 100) / 100,
  };
};

const sanitizeQuestionsForStudent = (questions: IQuizQuestion[]) =>
  questions.map((q) => ({
    _id: q._id,
    questionText: q.questionText,
    type: q.type,
    points: q.points,
    options: (q.options || []).map((opt) => ({
      _id: opt._id,
      text: opt.text,
    })),
  }));

/**
 * @desc    Tạo bài Quiz mới cho khóa học
 * @route   POST /api/quizzes/course/:courseId
 * @access  Private (Teacher owner, Admin)
 */
export const createQuiz = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const courseId = String(req.params.courseId);
    const course = await Course.findById(courseId);
    if (!course) {
      return next(
        new ErrorResponse(`Không tìm thấy khóa học với ID: ${courseId}`, 404)
      );
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền tạo Quiz cho khóa học này', 403)
      );
    }

    const {
      title,
      description,
      dueDate,
      timeLimitMinutes,
      maxAttempts,
      passingScore,
      isOpen,
      visibility,
      questions,
    } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return next(new ErrorResponse('Vui lòng nhập tiêu đề bài Quiz', 400));
    }

    const validated = validateAndBuildQuestions(questions);
    if (validated.error || !validated.questions || !validated.maxScore) {
      return next(
        new ErrorResponse(validated.error || 'Dữ liệu câu hỏi không hợp lệ', 400)
      );
    }

    let parsedDueDate: Date | null = null;
    if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
      const d = new Date(dueDate);
      if (isNaN(d.getTime())) {
        return next(new ErrorResponse('Hạn nộp Quiz không hợp lệ', 400));
      }
      parsedDueDate = d;
    }

    let parsedTimeLimit: number | null = null;
    if (
      timeLimitMinutes !== undefined &&
      timeLimitMinutes !== null &&
      timeLimitMinutes !== ''
    ) {
      const tl = Number(timeLimitMinutes);
      if (isNaN(tl) || tl < 1) {
        return next(
          new ErrorResponse('Thời gian làm bài tối thiểu là 1 phút', 400)
        );
      }
      parsedTimeLimit = Math.round(tl);
    }

    const parsedMaxAttempts =
      maxAttempts !== undefined && maxAttempts !== null && maxAttempts !== ''
        ? Number(maxAttempts)
        : 1;
    if (isNaN(parsedMaxAttempts) || parsedMaxAttempts < 1) {
      return next(
        new ErrorResponse('Số lần làm tối đa phải ít nhất là 1', 400)
      );
    }

    let parsedPassingScore = getEffectivePassingScore(validated.maxScore);
    if (passingScore !== undefined && passingScore !== null && passingScore !== '') {
      parsedPassingScore = Number(passingScore);
      if (
        isNaN(parsedPassingScore) ||
        parsedPassingScore < 0 ||
        parsedPassingScore > validated.maxScore
      ) {
        return next(
          new ErrorResponse(
            `Điểm đạt tối thiểu phải nằm trong khoảng 0 - ${validated.maxScore}`,
            400
          )
        );
      }
    }

    const parsedVisibility: VisibilityStatus =
      visibility === 'public' ? 'public' : 'private';

    const newQuiz = await Quiz.create({
      course: courseId,
      title: title.trim(),
      description:
        typeof description === 'string' && description.trim()
          ? description.trim()
          : undefined,
      dueDate: parsedDueDate,
      timeLimitMinutes: parsedTimeLimit,
      maxAttempts: Math.round(parsedMaxAttempts),
      maxScore: validated.maxScore,
      passingScore: parsedPassingScore,
      isOpen: typeof isOpen === 'boolean' ? isOpen : true,
      visibility: parsedVisibility,
      questions: validated.questions,
    });

    if (parsedVisibility === 'public') {
      await resyncCourseEnrollments(courseId);
    }

    res.status(201).json({
      success: true,
      message: 'Tạo bài Quiz thành công',
      data: newQuiz,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy danh sách Quiz của một khóa học
 * @route   GET /api/quizzes/course/:courseId
 * @access  Private (Teacher owner, Admin, Enrolled student)
 */
export const getQuizzesByCourse = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const courseId = String(req.params.courseId);
    const access = await ensureCourseQuizAccess(courseId, req.user);
    if (!access.allowed && access.error) {
      return next(access.error);
    }

    const filter: Record<string, unknown> = { course: courseId };
    if (!access.isTeacherOrAdmin) {
      filter.visibility = { $ne: 'private' };
    }

    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 });

    if (access.isTeacherOrAdmin) {
      const quizIds = quizzes.map((q) => q._id);
      const stats =
        quizIds.length > 0
          ? await QuizAttempt.aggregate<{
              _id: unknown;
              attemptCount: number;
              students: unknown[];
            }>([
              { $match: { quiz: { $in: quizIds } } },
              {
                $group: {
                  _id: '$quiz',
                  attemptCount: { $sum: 1 },
                  students: { $addToSet: '$student' },
                },
              },
            ])
          : [];

      const statsMap = new Map<
        string,
        { attemptCount: number; uniqueStudentsCount: number }
      >();
      for (const s of stats) {
        statsMap.set(String(s._id), {
          attemptCount: s.attemptCount,
          uniqueStudentsCount: s.students.length,
        });
      }

      const data = quizzes.map((q) => ({
        ...q.toObject(),
        ...(statsMap.get(q._id.toString()) || {
          attemptCount: 0,
          uniqueStudentsCount: 0,
        }),
      }));

      res.status(200).json({
        success: true,
        count: data.length,
        data,
      });
      return;
    }

    // Sinh viên: ẩn đáp án đúng & đính kèm số lần đã làm + điểm cao nhất
    const quizIds = quizzes.map((q) => q._id);
    const myAttempts =
      req.user && quizIds.length > 0
        ? await QuizAttempt.find({
            quiz: { $in: quizIds },
            student: req.user._id,
          }).select('quiz score submittedAt')
        : [];

    const myStatsMap = new Map<
      string,
      { myAttemptsCount: number; myBestScore: number | null }
    >();
    for (const att of myAttempts) {
      const qId = att.quiz.toString();
      const prev = myStatsMap.get(qId);
      if (!prev) {
        myStatsMap.set(qId, { myAttemptsCount: 1, myBestScore: att.score });
      } else {
        myStatsMap.set(qId, {
          myAttemptsCount: prev.myAttemptsCount + 1,
          myBestScore:
            prev.myBestScore === null || att.score > prev.myBestScore
              ? att.score
              : prev.myBestScore,
        });
      }
    }

    const sanitized = quizzes.map((q) => {
      const obj = q.toObject();
      const st = myStatsMap.get(q._id.toString()) || {
        myAttemptsCount: 0,
        myBestScore: null,
      };
      return {
        ...obj,
        questionsCount: obj.questions.length,
        questions: sanitizeQuestionsForStudent(obj.questions),
        ...st,
      };
    });

    res.status(200).json({
      success: true,
      count: sanitized.length,
      data: sanitized,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Lấy chi tiết Quiz theo ID
 * @route   GET /api/quizzes/:id
 * @access  Private (Teacher owner, Admin, Enrolled student)
 */
export const getQuizById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const quiz = await Quiz.findById(id).populate('course', 'title teacher');
    if (!quiz) {
      return next(new ErrorResponse(`Không tìm thấy bài Quiz với ID: ${id}`, 404));
    }

    const courseId =
      typeof quiz.course === 'object' && quiz.course && '_id' in quiz.course
        ? String((quiz.course as { _id: unknown })._id)
        : String(quiz.course);

    const access = await ensureCourseQuizAccess(courseId, req.user);
    if (!access.allowed && access.error) {
      return next(access.error);
    }

    if (!access.isTeacherOrAdmin && quiz.visibility === 'private') {
      return next(
        new ErrorResponse('Bài Quiz này hiện đang ở chế độ riêng tư', 403)
      );
    }

    if (access.isTeacherOrAdmin) {
      const attemptCount = await QuizAttempt.countDocuments({ quiz: id });
      res.status(200).json({
        success: true,
        data: {
          ...quiz.toObject(),
          attemptCount,
        },
      });
      return;
    }

    const obj = quiz.toObject();
    res.status(200).json({
      success: true,
      data: {
        ...obj,
        questionsCount: obj.questions.length,
        questions: sanitizeQuestionsForStudent(obj.questions),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cập nhật Quiz (khóa sửa câu hỏi nếu đã có SV làm bài)
 * @route   PUT /api/quizzes/:id
 * @access  Private (Teacher owner, Admin)
 */
export const updateQuiz = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const id = String(req.params.id);
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      return next(new ErrorResponse(`Không tìm thấy bài Quiz với ID: ${id}`, 404));
    }

    const course = await Course.findById(quiz.course);
    if (!course) {
      return next(new ErrorResponse('Không tìm thấy khóa học chứa Quiz này', 404));
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền chỉnh sửa bài Quiz này', 403)
      );
    }

    const attemptCount = await QuizAttempt.countDocuments({ quiz: id });
    const {
      title,
      description,
      dueDate,
      timeLimitMinutes,
      maxAttempts,
      passingScore,
      isOpen,
      visibility,
      questions,
    } = req.body;

    if (attemptCount > 0 && questions !== undefined) {
      return next(
        new ErrorResponse(
          'Không thể chỉnh sửa danh sách câu hỏi/đáp án sau khi đã có sinh viên làm bài',
          400
        )
      );
    }

    if (questions !== undefined) {
      const validated = validateAndBuildQuestions(questions);
      if (validated.error || !validated.questions || !validated.maxScore) {
        return next(
          new ErrorResponse(validated.error || 'Dữ liệu câu hỏi không hợp lệ', 400)
        );
      }
      quiz.questions = validated.questions;
      quiz.maxScore = validated.maxScore;
    }

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return next(new ErrorResponse('Tiêu đề Quiz không được để trống', 400));
      }
      quiz.title = title.trim();
    }

    if (description !== undefined) {
      quiz.description =
        typeof description === 'string' && description.trim()
          ? description.trim()
          : undefined;
    }

    if (dueDate !== undefined) {
      if (dueDate === null || dueDate === '') {
        quiz.dueDate = null;
      } else {
        const d = new Date(dueDate);
        if (isNaN(d.getTime())) {
          return next(new ErrorResponse('Hạn nộp Quiz không hợp lệ', 400));
        }
        quiz.dueDate = d;
      }
    }

    if (timeLimitMinutes !== undefined) {
      if (timeLimitMinutes === null || timeLimitMinutes === '') {
        quiz.timeLimitMinutes = null;
      } else {
        const tl = Number(timeLimitMinutes);
        if (isNaN(tl) || tl < 1) {
          return next(
            new ErrorResponse('Thời gian làm bài tối thiểu là 1 phút', 400)
          );
        }
        quiz.timeLimitMinutes = Math.round(tl);
      }
    }

    if (maxAttempts !== undefined) {
      const ma = Number(maxAttempts);
      if (isNaN(ma) || ma < 1) {
        return next(new ErrorResponse('Số lần làm tối đa phải ít nhất là 1', 400));
      }
      quiz.maxAttempts = Math.round(ma);
    }

    let passingScoreChanged = false;
    if (passingScore !== undefined) {
      if (passingScore === null || passingScore === '') {
        const nextPass = getEffectivePassingScore(quiz.maxScore);
        passingScoreChanged = nextPass !== quiz.passingScore;
        quiz.passingScore = nextPass;
      } else {
        const ps = Number(passingScore);
        if (isNaN(ps) || ps < 0 || ps > quiz.maxScore) {
          return next(
            new ErrorResponse(
              `Điểm đạt tối thiểu phải nằm trong khoảng 0 - ${quiz.maxScore}`,
              400
            )
          );
        }
        passingScoreChanged = ps !== quiz.passingScore;
        quiz.passingScore = ps;
      }
    } else if (questions !== undefined) {
      const nextPass = getEffectivePassingScore(quiz.maxScore);
      passingScoreChanged = nextPass !== quiz.passingScore;
      quiz.passingScore = nextPass;
    }

    if (typeof isOpen === 'boolean') {
      quiz.isOpen = isOpen;
    }

    let visibilityChanged = false;
    if (visibility !== undefined) {
      if (visibility !== 'public' && visibility !== 'private') {
        return next(
          new ErrorResponse('Trạng thái hiển thị phải là public hoặc private', 400)
        );
      }
      visibilityChanged = visibility !== quiz.visibility;
      quiz.visibility = visibility;
    }

    await quiz.save();

    if (visibilityChanged || passingScoreChanged) {
      await resyncCourseEnrollments(course._id.toString());
    }

    res.status(200).json({
      success: true,
      message: 'Cập nhật bài Quiz thành công',
      data: {
        ...quiz.toObject(),
        attemptCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Xóa Quiz và toàn bộ lượt làm bài liên quan
 * @route   DELETE /api/quizzes/:id
 * @access  Private (Teacher owner, Admin)
 */
export const deleteQuiz = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const id = String(req.params.id);
    const quiz = await Quiz.findById(id);
    if (!quiz) {
      return next(new ErrorResponse(`Không tìm thấy bài Quiz với ID: ${id}`, 404));
    }

    const course = await Course.findById(quiz.course);
    if (!course) {
      return next(new ErrorResponse('Không tìm thấy khóa học chứa Quiz này', 404));
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền xóa bài Quiz này', 403)
      );
    }

    const deletedAttempts = await QuizAttempt.deleteMany({ quiz: id });
    await quiz.deleteOne();
    await resyncCourseEnrollments(course._id.toString());

    res.status(200).json({
      success: true,
      message: 'Xóa bài Quiz thành công',
      data: {
        deletedAttemptsCount: deletedAttempts.deletedCount || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Sinh viên nộp bài làm Quiz (chấm tự động ngay lập tức)
 * @route   POST /api/quizzes/:quizId/submit
 * @access  Private (Student)
 */
export const submitQuiz = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const quizId = String(req.params.quizId);
    const { answers, startedAt, isAutoSubmitted } = req.body;

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return next(new ErrorResponse(`Không tìm thấy bài Quiz với ID: ${quizId}`, 404));
    }

    if (quiz.visibility === 'private') {
      return next(
        new ErrorResponse('Bài Quiz này hiện đang ở chế độ riêng tư', 403)
      );
    }

    if (quiz.isOpen === false) {
      return next(
        new ErrorResponse('Bài Quiz này đã được giảng viên đóng, không thể làm bài', 400)
      );
    }

    if (quiz.dueDate && new Date() > new Date(quiz.dueDate)) {
      return next(new ErrorResponse('Bài Quiz đã quá hạn nộp', 400));
    }

    const isEnrolled = await Enrollment.findOne({
      course: quiz.course,
      student: req.user._id,
      approvalStatus: { $ne: 'pending' },
    });
    if (!isEnrolled) {
      return next(
        new ErrorResponse(
          'Bạn chưa ghi danh vào khóa học này nên không thể làm Quiz',
          403
        )
      );
    }

    const existingAttemptsCount = await QuizAttempt.countDocuments({
      quiz: quizId,
      student: req.user._id,
    });
    if (existingAttemptsCount >= quiz.maxAttempts) {
      return next(
        new ErrorResponse(
          `Bạn đã sử dụng hết ${quiz.maxAttempts} lượt làm bài Quiz này`,
          400
        )
      );
    }

    // Gom đáp án sinh viên chọn theo questionId
    const submittedMap = new Map<string, Set<string>>();
    if (Array.isArray(answers)) {
      for (const ans of answers) {
        if (!ans || !ans.questionId) continue;
        const qIdStr = String(ans.questionId);
        const optIds = Array.isArray(ans.selectedOptionIds)
          ? ans.selectedOptionIds.map((id: unknown) => String(id))
          : [];
        submittedMap.set(qIdStr, new Set(optIds));
      }
    }

    let totalScore = 0;
    const gradedAnswers = quiz.questions.map((question) => {
      const qId = question._id!;
      const qIdStr = qId.toString();
      const validOptionIds = new Set(
        question.options.map((opt) => opt._id!.toString())
      );
      const selectedRaw = submittedMap.get(qIdStr) || new Set<string>();
      const selectedValid = [...selectedRaw].filter((id) => validOptionIds.has(id));

      const correctIds = question.options
        .filter((opt) => opt.isCorrect)
        .map((opt) => opt._id!.toString());

      // Exact match: phải chọn đúng và đủ toàn bộ đáp án đúng
      const isCorrect =
        selectedValid.length === correctIds.length &&
        correctIds.every((id) => selectedValid.includes(id));

      const pointsEarned = isCorrect ? question.points : 0;
      totalScore += pointsEarned;

      return {
        questionId: qId,
        selectedOptionIds: selectedValid.map((id) => new Types.ObjectId(id)),
        isCorrect,
        pointsEarned,
      };
    });

    const finalScore = Math.round(totalScore * 100) / 100;

    const attempt = await QuizAttempt.create({
      quiz: quiz._id,
      student: req.user._id,
      answers: gradedAnswers,
      score: finalScore,
      maxScore: quiz.maxScore,
      startedAt: startedAt ? new Date(startedAt) : undefined,
      submittedAt: new Date(),
      isAutoSubmitted: Boolean(isAutoSubmitted),
    });

    await syncEnrollmentProgress(
      req.user._id.toString(),
      quiz.course.toString()
    );

    res.status(201).json({
      success: true,
      message: 'Nộp bài Quiz thành công',
      data: {
        attempt,
        questionsReview: quiz.questions,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Sinh viên xem lịch sử các lần làm bài Quiz của bản thân (kèm đáp án review)
 * @route   GET /api/quizzes/:quizId/my-attempts
 * @access  Private (Student)
 */
export const getMyQuizAttempts = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const quizId = String(req.params.quizId);
    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return next(new ErrorResponse(`Không tìm thấy bài Quiz với ID: ${quizId}`, 404));
    }

    if (quiz.visibility === 'private') {
      return next(
        new ErrorResponse('Bài Quiz này hiện đang ở chế độ riêng tư', 403)
      );
    }

    const attempts = await QuizAttempt.find({
      quiz: quizId,
      student: req.user._id,
    }).sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      count: attempts.length,
      data: {
        attempts,
        questionsReview: attempts.length > 0 ? quiz.questions : [],
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Giảng viên xem danh sách kết quả làm Quiz của học viên
 * @route   GET /api/quizzes/:quizId/attempts
 * @access  Private (Teacher owner, Admin)
 */
export const getQuizAttemptsForTeacher = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next(
        new ErrorResponse('Vui lòng đăng nhập để thực hiện hành động này', 401)
      );
    }

    const quizId = String(req.params.quizId);
    const quiz = await Quiz.findById(quizId).populate('course', 'title teacher');
    if (!quiz) {
      return next(new ErrorResponse(`Không tìm thấy bài Quiz với ID: ${quizId}`, 404));
    }

    const courseId =
      typeof quiz.course === 'object' && quiz.course && '_id' in quiz.course
        ? String((quiz.course as { _id: unknown })._id)
        : String(quiz.course);

    const course = await Course.findById(courseId);
    if (!course) {
      return next(new ErrorResponse('Không tìm thấy khóa học chứa Quiz này', 404));
    }

    const isTeacherOwner = course.teacher.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    if (!isTeacherOwner && !isAdmin) {
      return next(
        new ErrorResponse('Bạn không có quyền xem kết quả bài Quiz này', 403)
      );
    }

    const attempts = await QuizAttempt.find({ quiz: quizId })
      .populate('student', 'name email avatar')
      .sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      count: attempts.length,
      data: attempts,
    });
  } catch (error) {
    next(error);
  }
};
