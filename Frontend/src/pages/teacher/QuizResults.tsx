import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { teacherApi } from '../../api/teacherApi';
import { useToast } from '../../components/Toast';
import type { Quiz, QuizAttempt } from '../../types';
import {
  convertScale10ToScale4,
  convertToScale10,
  getEffectivePassingScore,
  isAssignmentPassed,
} from '../../utils/gradeScale';
import {
  ArrowLeft,
  Award,
  Users,
  CheckCircle2,
  XCircle,
  Loader2,
  Eye,
  X,
  HelpCircle,
} from 'lucide-react';

export const QuizResults: React.FC = () => {
  const { id: quizId } = useParams<{ id: string }>();
  const { error: showError } = useToast();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedAttempt, setSelectedAttempt] = useState<QuizAttempt | null>(null);

  const loadData = useCallback(async () => {
    if (!quizId) return;
    try {
      setIsLoading(true);
      const [quizData, attemptList] = await Promise.all([
        teacherApi.getQuizById(quizId),
        teacherApi.getQuizAttempts(quizId),
      ]);
      setQuiz(quizData);
      setAttempts(attemptList);
    } catch {
      showError('Không thể tải kết quả bài Quiz.');
    } finally {
      setIsLoading(false);
    }
  }, [quizId, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm text-slate-500">Đang tải kết quả làm bài...</p>
      </div>
    );
  }

  const courseId =
    typeof quiz?.course === 'object' && quiz.course
      ? quiz.course._id
      : (quiz?.course as string);

  const courseTitle =
    typeof quiz?.course === 'object' && quiz.course
      ? quiz.course.title
      : 'Khóa học';

  const passingScore = quiz
    ? getEffectivePassingScore(quiz.maxScore, quiz.passingScore)
    : 0;

  const avgScore =
    attempts.length > 0
      ? Math.round(
          (attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length) * 100
        ) / 100
      : null;

  const passedAttempts = attempts.filter((a) =>
    quiz ? isAssignmentPassed(a.score, quiz.maxScore, quiz.passingScore) : false
  ).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <Link
          to={courseId ? `/teacher/courses/${courseId}/assignments` : '/teacher/dashboard'}
          className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Quay lại Quản lý Bài tập &amp; Quiz
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 mb-6 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
          {courseTitle}
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-2">
          Kết quả Quiz: {quiz?.title}
        </h1>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-3">
            <Users className="w-6 h-6 text-indigo-600" />
            <div>
              <p className="text-xs text-slate-500">Tổng lượt làm bài</p>
              <p className="text-lg font-extrabold text-slate-900">{attempts.length} lượt</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-3">
            <Award className="w-6 h-6 text-amber-500" />
            <div>
              <p className="text-xs text-slate-500">Điểm trung bình</p>
              <p className="text-lg font-extrabold text-slate-900">
                {avgScore !== null ? `${avgScore}/${quiz?.maxScore}` : 'Chưa có'}
              </p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center space-x-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500">Lượt đạt (≥ {passingScore})</p>
              <p className="text-lg font-extrabold text-slate-900">
                {passedAttempts} / {attempts.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center">
          <HelpCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">Chưa có sinh viên nào làm Quiz</h3>
          <p className="text-xs text-slate-500 mt-1">
            Khi sinh viên hoàn thành bài trắc nghiệm, kết quả sẽ hiển thị tại đây.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-5">Sinh viên</th>
                  <th className="py-3.5 px-5">Thời gian nộp</th>
                  <th className="py-3.5 px-5">Điểm số</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {attempts.map((att) => {
                  const student = att.student;
                  const studentName =
                    typeof student === 'object' && student ? student.name : 'Sinh viên';
                  const studentEmail =
                    typeof student === 'object' && student ? student.email : '';
                  const maxScore = quiz?.maxScore || att.maxScore || 10;
                  const passed = quiz
                    ? isAssignmentPassed(att.score, maxScore, quiz.passingScore)
                    : false;
                  const score10 = convertToScale10(att.score, maxScore);
                  const scale4 = convertScale10ToScale4(score10);

                  return (
                    <tr key={att._id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-800">{studentName}</p>
                        <p className="text-xs text-slate-500">{studentEmail}</p>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600">
                        {new Date(att.submittedAt).toLocaleString('vi-VN')}
                        {att.isAutoSubmitted && (
                          <span className="ml-2 px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                            Tự nộp (hết giờ)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="font-bold text-slate-900">
                          {att.score}/{maxScore}
                        </span>
                        <span className="text-xs text-slate-500 ml-1.5">
                          ({score10}/10 · {scale4.letterGrade})
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        {passed ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Đạt
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3 h-3 mr-1" />
                            Chưa đạt
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedAttempt(att)}
                          className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" />
                          Xem bài làm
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

      {/* Detail Modal */}
      {selectedAttempt && quiz && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Chi tiết bài làm:{' '}
                  {typeof selectedAttempt.student === 'object'
                    ? selectedAttempt.student.name
                    : 'Sinh viên'}
                </h3>
                <p className="text-xs text-slate-500">
                  Điểm: <strong>{selectedAttempt.score}/{quiz.maxScore}</strong> · Nộp lúc{' '}
                  {new Date(selectedAttempt.submittedAt).toLocaleString('vi-VN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAttempt(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {quiz.questions.map((q, idx) => {
                const record = selectedAttempt.answers.find(
                  (a) => String(a.questionId) === String(q._id)
                );
                const selectedIds = new Set(
                  (record?.selectedOptionIds || []).map((id) => String(id))
                );

                return (
                  <div
                    key={q._id || idx}
                    className={`p-4 rounded-xl border ${
                      record?.isCorrect
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : 'border-rose-200 bg-rose-50/30'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-700">
                        Câu {idx + 1} ({q.points} điểm)
                      </span>
                      <span
                        className={`text-xs font-bold ${
                          record?.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {record?.isCorrect
                          ? `+${record.pointsEarned} điểm (Đúng)`
                          : '0 điểm (Sai)'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mb-3">
                      {q.questionText}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const chosen = selectedIds.has(String(opt._id));
                        return (
                          <div
                            key={opt._id}
                            className={`px-3 py-2 rounded-lg text-xs border flex items-center justify-between ${
                              opt.isCorrect
                                ? 'bg-emerald-100/70 border-emerald-300 text-emerald-900 font-semibold'
                                : chosen
                                ? 'bg-rose-100/70 border-rose-300 text-rose-900'
                                : 'bg-white border-slate-200 text-slate-600'
                            }`}
                          >
                            <span>{opt.text}</span>
                            <span className="text-[11px] font-bold">
                              {chosen ? 'SV chọn' : ''}
                              {chosen && opt.isCorrect ? ' · ' : ''}
                              {opt.isCorrect ? 'Đáp án đúng' : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizResults;
