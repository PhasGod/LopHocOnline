import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import type { Course, Quiz, QuizAttempt, QuizQuestion } from '../../types';
import {
  convertScale10ToScale4,
  convertToScale10,
  getEffectivePassingScore,
  isAssignmentPassed,
} from '../../utils/gradeScale';
import {
  ArrowLeft,
  Clock,
  Award,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Play,
  Send,
  BookOpen,
  Calendar,
  HelpCircle,
  Lock,
} from 'lucide-react';

export const QuizDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [questionsReview, setQuestionsReview] = useState<QuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Active quiz-taking state
  const [isTaking, setIsTaking] = useState<boolean>(false);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string[]>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [viewingAttemptIndex, setViewingAttemptIndex] = useState<number>(0);
  const [currentTime] = useState<number>(() => Date.now());

  const hasAutoSubmittedRef = useRef<boolean>(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setErrorMsg(null);
      const [quizData, historyData] = await Promise.all([
        studentApi.getQuizById(id),
        studentApi.getMyQuizAttempts(id),
      ]);
      setQuiz(quizData);
      setAttempts(historyData.attempts || []);
      setQuestionsReview(historyData.questionsReview || []);
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      setErrorMsg(
        errObj?.response?.data?.error ||
          'Không thể tải bài Quiz hoặc bạn chưa có quyền truy cập.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmitQuiz = useCallback(
    async (isAuto = false) => {
      if (!id || !quiz || isSubmitting) return;
      try {
        setIsSubmitting(true);
        setErrorMsg(null);
        const payloadAnswers = quiz.questions.map((q) => ({
          questionId: String(q._id),
          selectedOptionIds: selectedAnswers[String(q._id)] || [],
        }));
        const res = await studentApi.submitQuiz(id, {
          answers: payloadAnswers,
          startedAt: startedAt || undefined,
          isAutoSubmitted: isAuto,
        });
        setAttempts((prev) => [res.attempt, ...prev]);
        setQuestionsReview(res.questionsReview || []);
        setViewingAttemptIndex(0);
        setIsTaking(false);
        setRemainingSeconds(null);
      } catch (err: unknown) {
        const errObj = err as { response?: { data?: { error?: string } } };
        setErrorMsg(
          errObj?.response?.data?.error || 'Nộp bài Quiz thất bại. Vui lòng thử lại!'
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [id, quiz, isSubmitting, selectedAnswers, startedAt]
  );

  // Countdown timer
  useEffect(() => {
    if (!isTaking || remainingSeconds === null) return;
    if (remainingSeconds <= 0) {
      if (!hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true;
        handleSubmitQuiz(true);
      }
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [isTaking, remainingSeconds, handleSubmitQuiz]);

  const handleStartQuiz = () => {
    if (!quiz) return;
    hasAutoSubmittedRef.current = false;
    setSelectedAnswers({});
    setStartedAt(new Date().toISOString());
    setRemainingSeconds(
      quiz.timeLimitMinutes ? quiz.timeLimitMinutes * 60 : null
    );
    setIsTaking(true);
    setErrorMsg(null);
  };

  const handleSelectOption = (
    question: QuizQuestion,
    optionId: string
  ) => {
    const qId = String(question._id);
    setSelectedAnswers((prev) => {
      const current = prev[qId] || [];
      if (question.type === 'single_choice') {
        return { ...prev, [qId]: [optionId] };
      }
      const exists = current.includes(optionId);
      return {
        ...prev,
        [qId]: exists
          ? current.filter((x) => x !== optionId)
          : [...current, optionId],
      };
    });
  };

  const formatSeconds = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm font-medium text-slate-500">Đang tải bài Quiz...</p>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Không thể truy cập bài Quiz</h2>
        <p className="mt-2 text-sm text-slate-500">
          {errorMsg || 'Bài Quiz này có thể đã bị ẩn hoặc xóa.'}
        </p>
        <button
          onClick={() => navigate(-1)}
          className="mt-6 inline-flex items-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Quay lại
        </button>
      </div>
    );
  }

  const courseObj = typeof quiz.course === 'object' ? (quiz.course as Course) : null;
  const courseId = courseObj?._id || (typeof quiz.course === 'string' ? quiz.course : null);
  const courseTitle = courseObj?.title || 'Khóa học';

  const isExpired = quiz.dueDate ? new Date(quiz.dueDate).getTime() < currentTime : false;
  const attemptsLeft = Math.max(0, quiz.maxAttempts - attempts.length);
  const canStart = quiz.isOpen && !isExpired && attemptsLeft > 0;
  const passingScore = getEffectivePassingScore(quiz.maxScore, quiz.passingScore);

  const bestScore =
    attempts.length > 0
      ? Math.max(...attempts.map((a) => a.score))
      : null;

  const activeReviewAttempt = attempts[viewingAttemptIndex] || null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center space-x-2 text-xs sm:text-sm text-slate-500">
        {courseId ? (
          <Link
            to={`/courses/${courseId}`}
            className="hover:text-indigo-600 transition flex items-center"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Về khóa học: {courseTitle}
          </Link>
        ) : (
          <button
            onClick={() => navigate(-1)}
            className="hover:text-indigo-600 transition flex items-center"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Quay lại
          </button>
        )}
        <span>/</span>
        <span className="text-slate-800 font-semibold truncate max-w-xs">
          {quiz.title}
        </span>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center">
          <AlertCircle className="w-5 h-5 mr-2.5 shrink-0 text-rose-600" />
          {errorMsg}
        </div>
      )}

      {/* Header Info */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 mb-2">
              <BookOpen className="w-4 h-4" />
              <span>{courseTitle}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {quiz.title}
            </h1>
            {quiz.description && (
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {quiz.description}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2 bg-gradient-to-r from-violet-50 to-indigo-50 border border-indigo-100 px-4 py-2.5 rounded-2xl self-start shrink-0">
            <Award className="w-5 h-5 text-indigo-600" />
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-400 uppercase block">
                {quiz.questions.length} câu · Đạt từ {passingScore}
              </span>
              <span className="text-lg font-black text-indigo-700">
                {quiz.maxScore} điểm
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 font-medium">
            <Clock className="w-4 h-4 mr-1.5 text-slate-400" />
            Thời gian: {quiz.timeLimitMinutes ? `${quiz.timeLimitMinutes} phút` : 'Không giới hạn'}
          </span>

          <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 font-medium">
            <HelpCircle className="w-4 h-4 mr-1.5 text-indigo-500" />
            Lượt làm: {attempts.length}/{quiz.maxAttempts} (Còn {attemptsLeft} lượt)
          </span>

          <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 font-medium">
            <Calendar className="w-4 h-4 mr-1.5 text-slate-400" />
            Hạn nộp:{' '}
            {quiz.dueDate
              ? new Date(quiz.dueDate).toLocaleString('vi-VN')
              : 'Không giới hạn'}
          </span>

          {bestScore !== null && (
            <span className="inline-flex items-center px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">
              Điểm cao nhất: {bestScore}/{quiz.maxScore}
            </span>
          )}
        </div>

        {!isTaking && (
          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            {canStart ? (
              <>
                <p className="text-xs text-slate-500">
                  {quiz.timeLimitMinutes
                    ? `Khi bấm "Bắt đầu làm bài", đồng hồ đếm ngược ${quiz.timeLimitMinutes} phút sẽ bắt đầu chạy.`
                    : 'Bạn có thể hoàn thành bài Quiz và hệ thống sẽ tự động chấm điểm ngay sau khi nộp.'}
                </p>
                <button
                  type="button"
                  onClick={handleStartQuiz}
                  className="inline-flex items-center px-6 py-3 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
                >
                  <Play className="w-4 h-4 mr-2" />
                  {attempts.length > 0 ? 'Làm lại Quiz' : 'Bắt đầu làm bài'}
                </button>
              </>
            ) : (
              <div className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center text-sm text-slate-700 font-medium">
                <Lock className="w-5 h-5 mr-2.5 text-slate-500 shrink-0" />
                {!quiz.isOpen
                  ? 'Bài Quiz này đã được giảng viên đóng, không thể làm bài.'
                  : isExpired
                  ? 'Bài Quiz đã quá hạn nộp.'
                  : `Bạn đã sử dụng hết ${quiz.maxAttempts} lượt làm bài cho Quiz này.`}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ĐANG LÀM BÀI QUIZ */}
      {isTaking && (
        <div className="space-y-6 mb-10">
          {/* Sticky Timer Bar */}
          <div className="sticky top-20 z-30 bg-white/95 backdrop-blur border border-indigo-200 rounded-2xl p-4 shadow-md flex items-center justify-between">
            <div className="text-sm font-bold text-slate-800">
              Đã chọn{' '}
              {
                Object.values(selectedAnswers).filter((arr) => arr.length > 0)
                  .length
              }{' '}
              / {quiz.questions.length} câu hỏi
            </div>

            <div className="flex items-center gap-4">
              {remainingSeconds !== null && (
                <div
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-black flex items-center border ${
                    remainingSeconds <= 60
                      ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}
                >
                  <Clock className="w-4 h-4 mr-1.5" />
                  {formatSeconds(remainingSeconds)}
                </div>
              )}

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmitQuiz(false)}
                className="inline-flex items-center px-5 py-2 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang nộp...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Nộp bài Quiz
                  </>
                )}
              </button>
            </div>
          </div>

          {quiz.questions.map((q, idx) => {
            const qId = String(q._id);
            const selected = selectedAnswers[qId] || [];
            return (
              <div
                key={qId || idx}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                    Câu {idx + 1} · {q.points} điểm
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {q.type === 'multiple_choice'
                      ? 'Chọn nhiều đáp án đúng'
                      : 'Chọn 1 đáp án đúng'}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 mb-4 whitespace-pre-line">
                  {q.questionText}
                </h3>

                <div className="space-y-2.5">
                  {q.options.map((opt) => {
                    const optId = String(opt._id);
                    const isChecked = selected.includes(optId);
                    return (
                      <button
                        key={optId}
                        type="button"
                        onClick={() => handleSelectOption(q, optId)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition flex items-center space-x-3 ${
                          isChecked
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-semibold shadow-sm'
                            : 'bg-slate-50/50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 flex items-center justify-center border shrink-0 ${
                            q.type === 'single_choice' ? 'rounded-full' : 'rounded-md'
                          } ${
                            isChecked
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isChecked && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* KẾT QUẢ & LỊCH SỬ LÀM BÀI */}
      {!isTaking && attempts.length > 0 && activeReviewAttempt && (
        <div className="space-y-6">
          {/* Attempt Selector if > 1 */}
          {attempts.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">
                Lịch sử các lần làm:
              </span>
              {attempts.map((att, idx) => (
                <button
                  key={att._id}
                  type="button"
                  onClick={() => setViewingAttemptIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    viewingAttemptIndex === idx
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Lần {attempts.length - idx}: {att.score}/{quiz.maxScore}
                </button>
              ))}
            </div>
          )}

          {/* Result Banner */}
          {(() => {
            const passed = isAssignmentPassed(
              activeReviewAttempt.score,
              quiz.maxScore,
              quiz.passingScore
            );
            const score10 = convertToScale10(
              activeReviewAttempt.score,
              quiz.maxScore
            );
            const scale4 = convertScale10ToScale4(score10);

            return (
              <div
                className={`rounded-3xl border-2 p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  passed
                    ? 'bg-emerald-50/80 border-emerald-300'
                    : 'bg-rose-50/80 border-rose-300'
                }`}
              >
                <div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-white mb-2 ${
                      passed ? 'bg-emerald-600' : 'bg-rose-600'
                    }`}
                  >
                    {passed ? 'Đạt yêu cầu' : 'Chưa đạt yêu cầu'}
                  </span>
                  <h2 className="text-xl font-black text-slate-900">
                    Điểm lần làm này: {activeReviewAttempt.score} / {quiz.maxScore}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Nộp lúc{' '}
                    {new Date(activeReviewAttempt.submittedAt).toLocaleString('vi-VN')}
                    {activeReviewAttempt.isAutoSubmitted && ' (Tự động nộp khi hết giờ)'}
                  </p>
                </div>

                <div className="bg-white px-5 py-3 rounded-2xl border border-slate-200 text-right shadow-sm">
                  <p className="text-xs text-slate-400 font-semibold uppercase">
                    Quy đổi hệ 10 &amp; hệ 4
                  </p>
                  <p className="text-lg font-black text-indigo-700">
                    {score10}/10 · {scale4.gpa4.toFixed(1)}/4.0 ({scale4.letterGrade})
                  </p>
                </div>
              </div>
            );
          })()}

          {/* Question-by-question review */}
          {questionsReview.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Chi tiết đáp án &amp; giải thích
              </h3>

              {questionsReview.map((q, idx) => {
                const rec = activeReviewAttempt.answers.find(
                  (a) => String(a.questionId) === String(q._id)
                );
                const selectedSet = new Set(
                  (rec?.selectedOptionIds || []).map((x) => String(x))
                );

                return (
                  <div
                    key={q._id || idx}
                    className={`bg-white rounded-2xl border p-5 shadow-sm ${
                      rec?.isCorrect ? 'border-emerald-200' : 'border-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-700">
                        Câu {idx + 1} ({q.points} điểm)
                      </span>
                      <span
                        className={`inline-flex items-center text-xs font-bold ${
                          rec?.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {rec?.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 mr-1" />
                            Đúng (+{rec.pointsEarned} điểm)
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4 mr-1" />
                            Sai (0 điểm)
                          </>
                        )}
                      </span>
                    </div>

                    <p className="text-sm font-bold text-slate-900 mb-3">
                      {q.questionText}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const chosen = selectedSet.has(String(opt._id));
                        return (
                          <div
                            key={opt._id}
                            className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center justify-between ${
                              opt.isCorrect
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                                : chosen
                                ? 'bg-rose-50 border-rose-300 text-rose-900 font-medium'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <span>{opt.text}</span>
                            <span className="text-[11px] font-bold">
                              {chosen && 'Bạn chọn'}
                              {chosen && opt.isCorrect && ' · '}
                              {opt.isCorrect && 'Đáp án đúng'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="mt-3 p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900">
                        <strong>Giải thích:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuizDetail;
