import { Types } from 'mongoose';
import Course from '../models/Course';
import Assignment from '../models/Assignment';
import Submission from '../models/Submission';
import Quiz from '../models/Quiz';
import QuizAttempt from '../models/QuizAttempt';
import Enrollment from '../models/Enrollment';
import {
  IAssignmentDocument,
  ICourseProgressSummary,
  IEnrollmentDocument,
  IQuizAttemptDocument,
  IQuizDocument,
  ISubmissionDocument,
} from '../types';
import {
  convertScale10ToScale4,
  convertToScale10,
  isAssignmentPassed,
} from './gradeScale';

interface CourseProgressInput {
  materialIds: Set<string>;
  assignments: Pick<IAssignmentDocument, '_id' | 'maxScore' | 'passingScore'>[];
  submissionsByStudent: Map<string, Map<string, Pick<ISubmissionDocument, 'grade'>>>;
  quizzes: Pick<IQuizDocument, '_id' | 'maxScore' | 'passingScore'>[];
  bestQuizScoreByStudent: Map<string, Map<string, number>>;
}

const extractIdString = (value: unknown): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value instanceof Types.ObjectId) return value.toString();
  if (typeof value === 'object' && '_id' in (value as Record<string, unknown>)) {
    const nested = (value as { _id?: unknown })._id;
    return nested ? String(nested) : '';
  }
  return String(value);
};

/**
 * Tính toán tiến độ, trạng thái hoàn thành và điểm trung bình cho một enrollment dựa trên dữ liệu đã gom nhóm
 */
const calculateSummary = (
  enrollment: IEnrollmentDocument,
  input: CourseProgressInput
): ICourseProgressSummary => {
  const {
    materialIds,
    assignments,
    submissionsByStudent,
    quizzes,
    bestQuizScoreByStudent,
  } = input;
  const studentId = extractIdString(enrollment.student);
  const studentSubs = submissionsByStudent.get(studentId) || new Map();
  const studentQuizScores = bestQuizScoreByStudent.get(studentId) || new Map();

  // Chỉ đếm những materialId hiện vẫn còn tồn tại trong khóa học
  const validCompletedMaterials = new Set<string>();
  for (const matId of enrollment.completedMaterials || []) {
    const idStr = matId.toString();
    if (materialIds.has(idStr)) {
      validCompletedMaterials.add(idStr);
    }
  }

  const completedMaterialsCount = validCompletedMaterials.size;
  const totalMaterialsCount = materialIds.size;

  let passedAssignmentsCount = 0;
  let gradedAssignmentsCount = 0;
  let totalScore10 = 0;

  for (const asm of assignments) {
    const asmId = asm._id.toString();
    const sub = studentSubs.get(asmId);
    if (!sub || typeof sub.grade !== 'number') {
      continue;
    }

    gradedAssignmentsCount += 1;
    totalScore10 += convertToScale10(sub.grade, asm.maxScore);

    if (isAssignmentPassed(sub.grade, asm.maxScore, asm.passingScore)) {
      passedAssignmentsCount += 1;
    }
  }

  for (const quiz of quizzes) {
    const quizId = quiz._id.toString();
    const bestScore = studentQuizScores.get(quizId);
    if (typeof bestScore !== 'number') {
      continue;
    }

    gradedAssignmentsCount += 1;
    totalScore10 += convertToScale10(bestScore, quiz.maxScore);

    if (isAssignmentPassed(bestScore, quiz.maxScore, quiz.passingScore)) {
      passedAssignmentsCount += 1;
    }
  }

  const totalAssignmentsCount = assignments.length + quizzes.length;
  const totalItems = totalMaterialsCount + totalAssignmentsCount;
  const completedItems = completedMaterialsCount + passedAssignmentsCount;

  const progressPercent =
    totalItems === 0 ? 0 : Math.round((completedItems / totalItems) * 100);

  const isCompleted =
    totalItems > 0 &&
    completedMaterialsCount === totalMaterialsCount &&
    passedAssignmentsCount === totalAssignmentsCount;

  const status = isCompleted ? 'completed' : 'in_progress';
  const completedAt = isCompleted
    ? enrollment.completedAt || new Date()
    : null;

  const averageScore10 =
    gradedAssignmentsCount > 0
      ? Math.round((totalScore10 / gradedAssignmentsCount) * 100) / 100
      : null;

  const scale4 =
    averageScore10 !== null ? convertScale10ToScale4(averageScore10) : null;

  return {
    progressPercent,
    completedMaterialsCount,
    totalMaterialsCount,
    passedAssignmentsCount,
    totalAssignmentsCount,
    status,
    completedAt,
    averageScore10,
    gpa4: scale4 ? scale4.gpa4 : null,
    letterGrade: scale4 ? scale4.letterGrade : null,
    gradedAssignmentsCount,
  };
};

/**
 * Đồng bộ lại trường status và completedAt vào DB nếu có thay đổi (tính động)
 */
const persistEnrollmentStatusIfChanged = async (
  enrollments: IEnrollmentDocument[],
  summaries: ICourseProgressSummary[]
): Promise<void> => {
  const bulkOps: Array<{
    updateOne: {
      filter: { _id: Types.ObjectId };
      update: { $set: { status: 'in_progress' | 'completed'; completedAt: Date | null } };
    };
  }> = [];

  for (let i = 0; i < enrollments.length; i++) {
    const enrollment = enrollments[i];
    const summary = summaries[i];
    const currentStatus = enrollment.status || 'in_progress';
    const currentCompletedAt = enrollment.completedAt ? enrollment.completedAt.getTime() : null;
    const nextCompletedAt = summary.completedAt ? summary.completedAt.getTime() : null;

    if (currentStatus !== summary.status || currentCompletedAt !== nextCompletedAt) {
      enrollment.status = summary.status;
      enrollment.completedAt = summary.completedAt;
      bulkOps.push({
        updateOne: {
          filter: { _id: enrollment._id },
          update: {
            $set: {
              status: summary.status,
              completedAt: summary.completedAt,
            },
          },
        },
      });
    }
  }

  if (bulkOps.length > 0) {
    await Enrollment.bulkWrite(bulkOps);
  }
};

/**
 * Gom bài nộp theo studentId -> assignmentId để tra cứu O(1)
 */
const buildSubmissionLookup = (
  submissions: Array<Pick<ISubmissionDocument, 'student' | 'assignment' | 'grade'>>
): Map<string, Map<string, Pick<ISubmissionDocument, 'grade'>>> => {
  const map = new Map<string, Map<string, Pick<ISubmissionDocument, 'grade'>>>();
  for (const sub of submissions) {
    const studentId = extractIdString(sub.student);
    const assignmentId = extractIdString(sub.assignment);
    if (!map.has(studentId)) {
      map.set(studentId, new Map());
    }
    map.get(studentId)!.set(assignmentId, sub);
  }
  return map;
};

const buildBestQuizScoreLookup = (
  attempts: Array<Pick<IQuizAttemptDocument, 'student' | 'quiz' | 'score'>>
): Map<string, Map<string, number>> => {
  const map = new Map<string, Map<string, number>>();
  for (const attempt of attempts) {
    const studentId = extractIdString(attempt.student);
    const quizId = extractIdString(attempt.quiz);
    if (!map.has(studentId)) {
      map.set(studentId, new Map());
    }
    const studentMap = map.get(studentId)!;
    const prev = studentMap.get(quizId);
    if (prev === undefined || attempt.score > prev) {
      studentMap.set(quizId, attempt.score);
    }
  }
  return map;
};

/**
 * Tính tiến độ & GPA cho danh sách enrollments thuộc CÙNG một khóa học (dùng cho Giảng viên / Chi tiết khóa học)
 */
export const computeCourseProgressForEnrollments = async (
  courseId: string,
  enrollments: IEnrollmentDocument[]
): Promise<ICourseProgressSummary[]> => {
  if (enrollments.length === 0) {
    return [];
  }

  const [course, assignments, quizzes] = await Promise.all([
    Course.findById(courseId).select('materials'),
    Assignment.find({ course: courseId, visibility: { $ne: 'private' } }).select(
      '_id maxScore passingScore'
    ),
    Quiz.find({ course: courseId, visibility: { $ne: 'private' } }).select(
      '_id maxScore passingScore'
    ),
  ]);

  const materialIds = new Set<string>(
    (course?.materials || [])
      .map((m) => (m._id ? m._id.toString() : ''))
      .filter(Boolean)
  );

  const assignmentIds = assignments.map((a) => a._id);
  const quizIds = quizzes.map((q) => q._id);
  const studentIds = enrollments
    .map((e) => extractIdString(e.student))
    .filter(Boolean);

  const [submissions, quizAttempts] = await Promise.all([
    assignmentIds.length > 0 && studentIds.length > 0
      ? Submission.find({
          assignment: { $in: assignmentIds },
          student: { $in: studentIds },
        }).select('student assignment grade')
      : Promise.resolve([]),
    quizIds.length > 0 && studentIds.length > 0
      ? QuizAttempt.find({
          quiz: { $in: quizIds },
          student: { $in: studentIds },
        }).select('student quiz score')
      : Promise.resolve([]),
  ]);

  const submissionsByStudent = buildSubmissionLookup(submissions);
  const bestQuizScoreByStudent = buildBestQuizScoreLookup(quizAttempts);

  const summaries = enrollments.map((enrollment) =>
    calculateSummary(enrollment, {
      materialIds,
      assignments,
      submissionsByStudent,
      quizzes,
      bestQuizScoreByStudent,
    })
  );

  await persistEnrollmentStatusIfChanged(enrollments, summaries);
  return summaries;
};

/**
 * Tính tiến độ & GPA cho danh sách enrollments thuộc NHIỀU khóa học của một sinh viên (dùng cho My Courses)
 */
export const computeProgressForStudentEnrollments = async (
  studentId: string,
  enrollments: IEnrollmentDocument[]
): Promise<ICourseProgressSummary[]> => {
  if (enrollments.length === 0) {
    return [];
  }

  const courseIds = enrollments
    .map((e) => extractIdString(e.course))
    .filter(Boolean);

  const [courses, assignments, quizzes] = await Promise.all([
    Course.find({ _id: { $in: courseIds } }).select('_id materials'),
    Assignment.find({
      course: { $in: courseIds },
      visibility: { $ne: 'private' },
    }).select('_id course maxScore passingScore'),
    Quiz.find({
      course: { $in: courseIds },
      visibility: { $ne: 'private' },
    }).select('_id course maxScore passingScore'),
  ]);

  const assignmentIds = assignments.map((a) => a._id);
  const quizIds = quizzes.map((q) => q._id);

  const [submissions, quizAttempts] = await Promise.all([
    assignmentIds.length > 0
      ? Submission.find({
          assignment: { $in: assignmentIds },
          student: studentId,
        }).select('student assignment grade')
      : Promise.resolve([]),
    quizIds.length > 0
      ? QuizAttempt.find({
          quiz: { $in: quizIds },
          student: studentId,
        }).select('student quiz score')
      : Promise.resolve([]),
  ]);

  const submissionsByStudent = buildSubmissionLookup(submissions);
  const bestQuizScoreByStudent = buildBestQuizScoreLookup(quizAttempts);

  const materialsByCourse = new Map<string, Set<string>>();
  for (const c of courses) {
    materialsByCourse.set(
      c._id.toString(),
      new Set(
        (c.materials || [])
          .map((m) => (m._id ? m._id.toString() : ''))
          .filter(Boolean)
      )
    );
  }

  const assignmentsByCourse = new Map<
    string,
    Pick<IAssignmentDocument, '_id' | 'maxScore' | 'passingScore'>[]
  >();
  for (const asm of assignments) {
    const cId = asm.course.toString();
    if (!assignmentsByCourse.has(cId)) {
      assignmentsByCourse.set(cId, []);
    }
    assignmentsByCourse.get(cId)!.push(asm);
  }

  const quizzesByCourse = new Map<
    string,
    Pick<IQuizDocument, '_id' | 'maxScore' | 'passingScore'>[]
  >();
  for (const quiz of quizzes) {
    const cId = quiz.course.toString();
    if (!quizzesByCourse.has(cId)) {
      quizzesByCourse.set(cId, []);
    }
    quizzesByCourse.get(cId)!.push(quiz);
  }

  const summaries = enrollments.map((enrollment) => {
    const cId = extractIdString(enrollment.course);
    return calculateSummary(enrollment, {
      materialIds: materialsByCourse.get(cId) || new Set<string>(),
      assignments: assignmentsByCourse.get(cId) || [],
      submissionsByStudent,
      quizzes: quizzesByCourse.get(cId) || [],
      bestQuizScoreByStudent,
    });
  });

  await persistEnrollmentStatusIfChanged(enrollments, summaries);
  return summaries;
};

/**
 * Đồng bộ nhanh tiến độ của 1 sinh viên trong 1 khóa học (gọi sau khi chấm điểm hoặc cập nhật tài liệu)
 */
export const syncEnrollmentProgress = async (
  studentId: string,
  courseId: string
): Promise<ICourseProgressSummary | null> => {
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
  });

  if (!enrollment) {
    return null;
  }

  const [summary] = await computeCourseProgressForEnrollments(courseId, [
    enrollment,
  ]);
  return summary || null;
};
