import React, { useState } from 'react';
import { teacherApi } from '../../api/teacherApi';
import { useToast } from '../../components/Toast';
import type {
  Quiz,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
  VisibilityStatus,
} from '../../types';
import { getEffectivePassingScore } from '../../utils/gradeScale';
import {
  X,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  Lock,
  CheckSquare,
  CircleDot,
  Eye,
  EyeOff,
} from 'lucide-react';

interface QuizEditorModalProps {
  courseId: string;
  editingQuiz: Quiz | null;
  onClose: () => void;
  onSaved: () => void;
}

const createEmptyQuestion = (): QuizQuestion => ({
  questionText: '',
  type: 'single_choice',
  points: 1,
  explanation: '',
  options: [
    { text: '', isCorrect: true },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ],
});

const toLocalDatetimeInput = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export const QuizEditorModal: React.FC<QuizEditorModalProps> = ({
  courseId,
  editingQuiz,
  onClose,
  onSaved,
}) => {
  const { success } = useToast();
  const isEditMode = Boolean(editingQuiz);
  const questionsLocked = Boolean(
    editingQuiz && (editingQuiz.attemptCount || 0) > 0
  );

  const [title, setTitle] = useState<string>(editingQuiz?.title || '');
  const [description, setDescription] = useState<string>(
    editingQuiz?.description || ''
  );
  const [dueDate, setDueDate] = useState<string>(
    toLocalDatetimeInput(editingQuiz?.dueDate)
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<string>(
    editingQuiz?.timeLimitMinutes ? String(editingQuiz.timeLimitMinutes) : ''
  );
  const [maxAttempts, setMaxAttempts] = useState<number>(
    editingQuiz?.maxAttempts || 1
  );
  const [passingScoreInput, setPassingScoreInput] = useState<string>(
    editingQuiz?.passingScore !== undefined && editingQuiz?.passingScore !== null
      ? String(editingQuiz.passingScore)
      : ''
  );
  const [isOpen, setIsOpen] = useState<boolean>(
    editingQuiz ? editingQuiz.isOpen : true
  );
  const [visibility, setVisibility] = useState<VisibilityStatus>(
    editingQuiz?.visibility || 'private'
  );
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    editingQuiz?.questions && editingQuiz.questions.length > 0
      ? editingQuiz.questions.map((q) => ({
          _id: q._id,
          questionText: q.questionText,
          type: q.type,
          points: q.points,
          explanation: q.explanation || '',
          options: q.options.map((o) => ({
            _id: o._id,
            text: o.text,
            isCorrect: Boolean(o.isCorrect),
          })),
        }))
      : [createEmptyQuestion()]
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const totalPoints =
    Math.round(
      questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0) * 100
    ) / 100;

  const updateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q))
    );
  };

  const handleTypeChange = (index: number, nextType: QuizQuestionType) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        let nextOptions = q.options;
        if (nextType === 'single_choice') {
          const firstCorrectIdx = q.options.findIndex((o) => o.isCorrect);
          const targetIdx = firstCorrectIdx >= 0 ? firstCorrectIdx : 0;
          nextOptions = q.options.map((o, oIdx) => ({
            ...o,
            isCorrect: oIdx === targetIdx,
          }));
        }
        return { ...q, type: nextType, options: nextOptions };
      })
    );
  };

  const updateOption = (
    qIndex: number,
    optIndex: number,
    patch: Partial<QuizOption>
  ) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const nextOptions = q.options.map((opt, oIdx) => {
          if (q.type === 'single_choice' && patch.isCorrect === true) {
            return { ...opt, isCorrect: oIdx === optIndex };
          }
          return oIdx === optIndex ? { ...opt, ...patch } : opt;
        });
        return { ...q, options: nextOptions };
      })
    );
  };

  const addOption = (qIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qIndex
          ? { ...q, options: [...q.options, { text: '', isCorrect: false }] }
          : q
      )
    );
  };

  const removeOption = (qIndex: number, optIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex || q.options.length <= 2) return q;
        const filtered = q.options.filter((_, oIdx) => oIdx !== optIndex);
        if (
          q.type === 'single_choice' &&
          !filtered.some((o) => o.isCorrect) &&
          filtered.length > 0
        ) {
          filtered[0] = { ...filtered[0], isCorrect: true };
        }
        return { ...q, options: filtered };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Vui lòng nhập tiêu đề bài Quiz');
      return;
    }

    if (!questionsLocked) {
      if (questions.length === 0) {
        setFormError('Bài Quiz phải có ít nhất 1 câu hỏi');
        return;
      }
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        if (!q.questionText.trim()) {
          setFormError(`Câu hỏi số ${i + 1} chưa có nội dung`);
          return;
        }
        if (!q.points || q.points <= 0) {
          setFormError(`Điểm của câu hỏi số ${i + 1} phải lớn hơn 0`);
          return;
        }
        if (q.options.length < 2) {
          setFormError(`Câu hỏi số ${i + 1} cần ít nhất 2 lựa chọn`);
          return;
        }
        if (q.options.some((o) => !o.text.trim())) {
          setFormError(`Câu hỏi số ${i + 1} có lựa chọn bị bỏ trống`);
          return;
        }
        const correctCount = q.options.filter((o) => o.isCorrect).length;
        if (q.type === 'single_choice' && correctCount !== 1) {
          setFormError(
            `Câu hỏi 1 đáp án (số ${i + 1}) phải chọn đúng 1 đáp án đúng`
          );
          return;
        }
        if (q.type === 'multiple_choice' && correctCount < 1) {
          setFormError(
            `Câu hỏi nhiều đáp án (số ${i + 1}) phải có ít nhất 1 đáp án đúng`
          );
          return;
        }
      }
    }

    const effectiveMax = questionsLocked
      ? editingQuiz?.maxScore || totalPoints
      : totalPoints;
    const parsedPassing =
      passingScoreInput.trim() !== ''
        ? Number(passingScoreInput)
        : getEffectivePassingScore(effectiveMax);

    if (
      Number.isNaN(parsedPassing) ||
      parsedPassing < 0 ||
      parsedPassing > effectiveMax
    ) {
      setFormError(
        `Điểm đạt tối thiểu phải nằm trong khoảng 0 - ${effectiveMax}`
      );
      return;
    }

    try {
      setIsSubmitting(true);
      const basePayload = {
        title: title.trim(),
        description: description.trim() || undefined,
        dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        timeLimitMinutes: timeLimitMinutes.trim()
          ? Number(timeLimitMinutes)
          : null,
        maxAttempts: Math.max(1, Number(maxAttempts) || 1),
        passingScore: parsedPassing,
        isOpen,
        visibility,
      };

      if (isEditMode && editingQuiz) {
        await teacherApi.updateQuiz(
          editingQuiz._id,
          questionsLocked
            ? basePayload
            : {
                ...basePayload,
                questions: questions.map((q) => ({
                  questionText: q.questionText.trim(),
                  type: q.type,
                  points: Number(q.points),
                  explanation: q.explanation?.trim() || undefined,
                  options: q.options.map((o) => ({
                    text: o.text.trim(),
                    isCorrect: Boolean(o.isCorrect),
                  })),
                })),
              }
        );
        success('Cập nhật Quiz thành công', `Đã lưu thay đổi cho "${title.trim()}".`);
      } else {
        await teacherApi.createQuiz(courseId, {
          ...basePayload,
          questions: questions.map((q) => ({
            questionText: q.questionText.trim(),
            type: q.type,
            points: Number(q.points),
            explanation: q.explanation?.trim() || undefined,
            options: q.options.map((o) => ({
              text: o.text.trim(),
              isCorrect: Boolean(o.isCorrect),
            })),
          })),
        });
        success(
          'Tạo Quiz thành công',
          `Đã tạo "${title.trim()}" (${
            visibility === 'private' ? 'Đang ở chế độ Private' : 'Đã Public cho SV'
          }).`
        );
      }

      onSaved();
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { error?: string } } };
      setFormError(
        errObj?.response?.data?.error ||
          'Không thể lưu bài Quiz. Vui lòng kiểm tra lại!'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {isEditMode ? 'Chỉnh sửa bài Quiz trắc nghiệm' : 'Tạo bài Quiz trắc nghiệm mới'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Hỗ trợ câu hỏi 1 đáp án &amp; nhiều đáp án đúng, tự động chấm điểm khi SV nộp.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center">
              <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
              {formError}
            </div>
          )}

          {/* Thông tin chung */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tiêu đề bài Quiz <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Kiểm tra trắc nghiệm Chương 1 - React Hooks"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mô tả / Ghi chú cho học viên
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Hướng dẫn làm bài, phạm vi kiến thức..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hạn nộp (tùy chọn — để trống nếu không giới hạn ngày)
              </label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Thời gian làm bài (phút — để trống nếu không giới hạn)
              </label>
              <input
                type="number"
                min="1"
                max="300"
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(e.target.value)}
                placeholder="VD: 15"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Số lần làm tối đa
              </label>
              <input
                type="number"
                min="1"
                max="20"
                required
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Điểm đạt tối thiểu (Tổng điểm: {totalPoints} · Mặc định 40% ={' '}
                {getEffectivePassingScore(totalPoints)})
              </label>
              <input
                type="number"
                min="0"
                max={totalPoints || 100}
                step="0.25"
                value={passingScoreInput}
                onChange={(e) => setPassingScoreInput(e.target.value)}
                placeholder={`Mặc định ${getEffectivePassingScore(totalPoints)}`}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Trạng thái hiển thị & đóng mở */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Chế độ hiển thị với học viên
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`flex items-center justify-center px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    visibility === 'private'
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5 mr-1.5" />
                  Private (Ẩn)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('public')}
                  className={`flex items-center justify-center px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                    visibility === 'public'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 mr-1.5" />
                  Public (Hiện)
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isOpen}
                  onChange={(e) => setIsOpen(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Mở cho phép sinh viên làm bài (nếu bỏ chọn sẽ khóa làm bài)
                </span>
              </label>
            </div>
          </div>

          {/* Danh sách câu hỏi */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Danh sách câu hỏi ({questions.length} câu · Tổng {totalPoints} điểm)
                </h4>
                <p className="text-xs text-slate-500">
                  Câu nhiều đáp án được chấm theo quy tắc đúng hoàn toàn (Exact match).
                </p>
              </div>
              {!questionsLocked && (
                <button
                  type="button"
                  onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion()])}
                  className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  Thêm câu hỏi
                </button>
              )}
            </div>

            {questionsLocked && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center">
                <Lock className="w-4 h-4 mr-2 shrink-0" />
                Đã có {editingQuiz?.attemptCount} lượt sinh viên làm bài nên danh sách câu hỏi và đáp án được khóa để bảo toàn kết quả.
              </div>
            )}

            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="p-4 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                    Câu {qIdx + 1}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={questionsLocked}
                      value={q.type}
                      onChange={(e) =>
                        handleTypeChange(qIdx, e.target.value as QuizQuestionType)
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium bg-white disabled:bg-slate-100"
                    >
                      <option value="single_choice">1 đáp án đúng</option>
                      <option value="multiple_choice">Nhiều đáp án đúng</option>
                    </select>

                    <div className="flex items-center space-x-1">
                      <span className="text-xs text-slate-500">Điểm:</span>
                      <input
                        type="number"
                        min="0.25"
                        step="0.25"
                        disabled={questionsLocked}
                        value={q.points}
                        onChange={(e) =>
                          updateQuestion(qIdx, { points: Number(e.target.value) })
                        }
                        className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-center disabled:bg-slate-100"
                      />
                    </div>

                    {!questionsLocked && questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, idx) => idx !== qIdx))
                        }
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"
                        title="Xóa câu hỏi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <textarea
                    rows={2}
                    disabled={questionsLocked}
                    value={q.questionText}
                    onChange={(e) =>
                      updateQuestion(qIdx, { questionText: e.target.value })
                    }
                    placeholder="Nhập nội dung câu hỏi..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
                  />
                </div>

                {/* Options */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>
                      {q.type === 'single_choice'
                        ? 'Chọn 1 đáp án đúng:'
                        : 'Tick tất cả các đáp án đúng:'}
                    </span>
                    {!questionsLocked && (
                      <button
                        type="button"
                        onClick={() => addOption(qIdx)}
                        className="text-indigo-600 hover:underline flex items-center"
                      >
                        <Plus className="w-3 h-3 mr-0.5" />
                        Thêm lựa chọn
                      </button>
                    )}
                  </div>

                  {q.options.map((opt, oIdx) => (
                    <div key={oIdx} className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={questionsLocked}
                        onClick={() =>
                          updateOption(qIdx, oIdx, {
                            isCorrect:
                              q.type === 'single_choice' ? true : !opt.isCorrect,
                          })
                        }
                        className={`p-1.5 rounded-lg border transition shrink-0 ${
                          opt.isCorrect
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-600'
                            : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                        }`}
                        title={opt.isCorrect ? 'Đáp án đúng' : 'Đánh dấu đáp án đúng'}
                      >
                        {q.type === 'single_choice' ? (
                          <CircleDot className="w-4 h-4" />
                        ) : (
                          <CheckSquare className="w-4 h-4" />
                        )}
                      </button>

                      <input
                        type="text"
                        disabled={questionsLocked}
                        value={opt.text}
                        onChange={(e) =>
                          updateOption(qIdx, oIdx, { text: e.target.value })
                        }
                        placeholder={`Lựa chọn ${String.fromCharCode(65 + oIdx)}...`}
                        className={`flex-1 px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50 ${
                          opt.isCorrect
                            ? 'border-emerald-300 bg-emerald-50/30 font-medium'
                            : 'border-slate-200'
                        }`}
                      />

                      {!questionsLocked && q.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(qIdx, oIdx)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg transition"
                          title="Xóa lựa chọn"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <input
                    type="text"
                    disabled={questionsLocked}
                    value={q.explanation || ''}
                    onChange={(e) =>
                      updateQuestion(qIdx, { explanation: e.target.value })
                    }
                    placeholder="Giải thích đáp án (tùy chọn, hiện cho SV sau khi nộp)..."
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-600 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Modal Footer */}
          <div className="pt-4 border-t border-slate-100 flex space-x-3 sticky bottom-0 bg-white">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Đang lưu...
                </>
              ) : isEditMode ? (
                'Lưu thay đổi Quiz'
              ) : (
                'Tạo bài Quiz'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuizEditorModal;
