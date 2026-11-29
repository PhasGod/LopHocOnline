import React from 'react';
import type {
  Assignment,
  Quiz,
  Submission,
  CourseProgressSummary,
} from '../../types';
import {
  convertScale10ToScale4,
  convertToScale10,
  getEffectivePassingScore,
  isAssignmentPassed,
} from '../../utils/gradeScale';
import {
  Award,
  FileText,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
} from 'lucide-react';

interface CourseGradesViewProps {
  assignments: Assignment[];
  quizzes: Quiz[];
  submissionMap: Record<string, Submission | null>;
  progress: CourseProgressSummary | null;
  onOpenAssignment: (assignmentId: string) => void;
  onOpenQuiz: (quizId: string) => void;
}

export const CourseGradesView: React.FC<CourseGradesViewProps> = ({
  assignments,
  quizzes,
  submissionMap,
  progress,
  onOpenAssignment,
  onOpenQuiz,
}) => {
  const totalAssessments = assignments.length + quizzes.length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Course Grade Summary */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center">
            <Award className="w-5 h-5 mr-2 text-indigo-600" />
            Bảng điểm chi tiết môn học
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Tổng hợp toàn bộ điểm Bài tập (Assignment) và Trắc nghiệm (Quiz) đã được công khai.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl px-5 py-3 shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-500">
              Điểm TB môn học
            </p>
            <p className="text-xl font-black text-indigo-700">
              {progress && progress.averageScore10 !== null
                ? `${progress.averageScore10}/10`
                : 'Chưa có'}
            </p>
          </div>
          {progress && progress.gpa4 !== null && (
            <div className="pl-4 border-l border-indigo-200 text-right">
              <p className="text-[11px] font-bold uppercase text-slate-500">
                Hệ 4 / Điểm chữ
              </p>
              <p className="text-lg font-black text-slate-900">
                {progress.gpa4.toFixed(1)} · {progress.letterGrade}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Unified Gradebook Table */}
      {totalAssessments === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm">
          <Award className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">
            Chưa có đầu điểm nào trong khóa học
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Khi giảng viên công khai Bài tập hoặc Quiz, điểm số sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Đầu điểm</th>
                  <th className="py-3.5 px-4">Hạn nộp</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4">Điểm số</th>
                  <th className="py-3.5 px-4">Nhận xét / Ghi chú</th>
                  <th className="py-3.5 px-5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {/* Assignments */}
                {assignments.map((asm) => {
                  const sub = submissionMap[asm._id];
                  const isGraded = sub && typeof sub.grade === 'number';
                  const passed = isGraded
                    ? isAssignmentPassed(sub.grade, asm.maxScore, asm.passingScore)
                    : false;
                  const score10 = isGraded
                    ? convertToScale10(sub.grade!, asm.maxScore)
                    : null;
                  const scale4 =
                    score10 !== null ? convertScale10ToScale4(score10) : null;
                  const passing = getEffectivePassingScore(
                    asm.maxScore,
                    asm.passingScore
                  );

                  return (
                    <tr
                      key={`asm-${asm._id}`}
                      className="hover:bg-slate-50/60 transition"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{asm.title}</p>
                            <p className="text-[11px] text-slate-400">
                              Bài tập · Đạt ≥ {passing}/{asm.maxScore}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600">
                        {asm.dueDate
                          ? new Date(asm.dueDate).toLocaleDateString('vi-VN')
                          : 'Không giới hạn'}
                      </td>
                      <td className="py-4 px-4">
                        {isGraded ? (
                          <div className="flex flex-wrap gap-1">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                passed
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {passed ? (
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                              ) : (
                                <XCircle className="w-3 h-3 mr-1" />
                              )}
                              {passed ? 'Đạt' : 'Chưa đạt'}
                            </span>
                            {sub?.isLate && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                                Trễ
                              </span>
                            )}
                          </div>
                        ) : sub ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            <Clock className="w-3 h-3 mr-1" />
                            Chờ chấm
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            Chưa nộp
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {isGraded ? (
                          <div>
                            <span className="font-black text-slate-900">
                              {sub.grade}/{asm.maxScore}
                            </span>
                            {scale4 && (
                              <p className="text-[11px] text-indigo-600 font-semibold">
                                {score10}/10 · {scale4.letterGrade}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">—</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600 max-w-xs">
                        {sub?.feedback ? (
                          <span className="line-clamp-2 italic">“{sub.feedback}”</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenAssignment(asm._id)}
                          className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
                        >
                          Mở
                          <ExternalLink className="w-3 h-3 ml-1" />
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {/* Quizzes */}
                {quizzes.map((quiz) => {
                  const hasScore =
                    quiz.myBestScore !== undefined && quiz.myBestScore !== null;
                  const passed = hasScore
                    ? isAssignmentPassed(
                        quiz.myBestScore!,
                        quiz.maxScore,
                        quiz.passingScore
                      )
                    : false;
                  const score10 = hasScore
                    ? convertToScale10(quiz.myBestScore!, quiz.maxScore)
                    : null;
                  const scale4 =
                    score10 !== null ? convertScale10ToScale4(score10) : null;
                  const passing = getEffectivePassingScore(
                    quiz.maxScore,
                    quiz.passingScore
                  );

                  return (
                    <tr
                      key={`quiz-${quiz._id}`}
                      className="hover:bg-slate-50/60 transition"
                    >
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                            <HelpCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{quiz.title}</p>
                            <p className="text-[11px] text-slate-400">
                              Quiz · Đạt ≥ {passing}/{quiz.maxScore}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600">
                        {quiz.dueDate
                          ? new Date(quiz.dueDate).toLocaleDateString('vi-VN')
                          : 'Không giới hạn'}
                      </td>
                      <td className="py-4 px-4">
                        {hasScore ? (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              passed
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {passed ? (
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                            ) : (
                              <XCircle className="w-3 h-3 mr-1" />
                            )}
                            {passed ? 'Đạt' : 'Chưa đạt'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            Chưa làm
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {hasScore ? (
                          <div>
                            <span className="font-black text-slate-900">
                              {quiz.myBestScore}/{quiz.maxScore}
                            </span>
                            {scale4 && (
                              <p className="text-[11px] text-indigo-600 font-semibold">
                                {score10}/10 · {scale4.letterGrade}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">—</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600">
                        Điểm cao nhất ({quiz.myAttemptsCount || 0}/{quiz.maxAttempts} lượt)
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenQuiz(quiz._id)}
                          className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
                        >
                          Mở
                          <ExternalLink className="w-3 h-3 ml-1" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseGradesView;
