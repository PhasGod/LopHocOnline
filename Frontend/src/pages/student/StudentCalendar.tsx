import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import type { StudentOverviewTaskItem } from '../../types';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  FileText,
  HelpCircle,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';

const COURSE_COLORS = [
  'bg-indigo-50 text-indigo-700 border-indigo-200',
  'bg-emerald-50 text-emerald-700 border-emerald-200',
  'bg-violet-50 text-violet-700 border-violet-200',
  'bg-amber-50 text-amber-800 border-amber-200',
  'bg-rose-50 text-rose-700 border-rose-200',
  'bg-cyan-50 text-cyan-700 border-cyan-200',
];

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const toDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const StudentCalendar: React.FC = () => {
  const navigate = useNavigate();

  const [events, setEvents] = useState<StudentOverviewTaskItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    let isMounted = true;
    const loadCalendar = async () => {
      try {
        setIsLoading(true);
        const data = await studentApi.getStudentOverview();
        if (isMounted) {
          setEvents(data.calendarEvents || []);
        }
      } catch {
        if (isMounted) {
          setErrorMsg('Không thể tải dữ liệu lịch học.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    loadCalendar();
    return () => {
      isMounted = false;
    };
  }, []);

  const courseColorMap = useMemo(() => {
    const map = new Map<string, string>();
    let idx = 0;
    for (const ev of events) {
      if (!map.has(ev.courseId)) {
        map.set(ev.courseId, COURSE_COLORS[idx % COURSE_COLORS.length]);
        idx += 1;
      }
    }
    return map;
  }, [events]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, StudentOverviewTaskItem[]>();
    for (const ev of events) {
      if (!ev.dueDate) continue;
      const key = toDateKey(new Date(ev.dueDate));
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(ev);
    }
    return map;
  }, [events]);

  const calendarCells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Chuyển Chủ Nhật (0) thành 6, Thứ 2 (1) thành 0
    const startOffset = (firstDay.getDay() + 6) % 7;
    const cells: Array<{ date: Date; inMonth: boolean }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({
        date: new Date(year, month, -i),
        inMonth: false,
      });
    }
    for (let d = 1; d <= lastDay.getDate(); d++) {
      cells.push({
        date: new Date(year, month, d),
        inMonth: true,
      });
    }
    while (cells.length % 7 !== 0) {
      const nextOffset = cells.length - (startOffset + lastDay.getDate()) + 1;
      cells.push({
        date: new Date(year, month + 1, nextOffset),
        inMonth: false,
      });
    }
    return cells;
  }, [currentMonth]);

  const monthEvents = useMemo(() => {
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();
    return events
      .filter((ev) => {
        if (!ev.dueDate) return false;
        const d = new Date(ev.dueDate);
        return d.getFullYear() === y && d.getMonth() === m;
      })
      .sort(
        (a, b) =>
          new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
      );
  }, [events, currentMonth]);

  const todayKey = toDateKey(new Date());

  const openItem = (ev: StudentOverviewTaskItem) => {
    navigate(ev.kind === 'quiz' ? `/quizzes/${ev.id}` : `/assignments/${ev.id}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-3 text-sm font-medium text-slate-500">
          Đang tải lịch học...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <CalendarIcon className="w-4 h-4" />
            <span>Lịch hạn nộp (Calendar)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Lịch Bài tập &amp; Quiz
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Theo dõi hạn nộp của tất cả Bài tập và bài Quiz theo từng ngày, bấm vào sự kiện để mở bài làm.
          </p>
        </div>

        {/* Month Switcher */}
        <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-xl p-1.5 shadow-sm self-start">
          <button
            type="button"
            onClick={() =>
              setCurrentMonth(
                (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
              )
            }
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition"
            title="Tháng trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-sm font-bold text-slate-800 min-w-[140px] text-center capitalize">
            Tháng {currentMonth.getMonth() + 1} / {currentMonth.getFullYear()}
          </span>
          <button
            type="button"
            onClick={() =>
              setCurrentMonth(
                (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
              )
            }
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition"
            title="Tháng sau"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
          >
            Hôm nay
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center">
          <AlertCircle className="w-5 h-5 mr-2 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Monthly Grid */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden mb-8">
        <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {calendarCells.map((cell) => {
            const key = toDateKey(cell.date);
            const dayEvents = eventsByDate.get(key) || [];
            const isToday = key === todayKey;

            return (
              <div
                key={key}
                className={`min-h-[110px] p-2 flex flex-col ${
                  cell.inMonth ? 'bg-white' : 'bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                      isToday
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : cell.inMonth
                        ? 'text-slate-800'
                        : 'text-slate-400'
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                </div>

                <div className="space-y-1 overflow-y-auto">
                  {dayEvents.map((ev) => {
                    const colorClass =
                      courseColorMap.get(ev.courseId) || COURSE_COLORS[0];
                    return (
                      <button
                        key={`${ev.kind}-${ev.id}`}
                        type="button"
                        onClick={() => openItem(ev)}
                        className={`w-full text-left px-2 py-1 rounded-lg border text-[11px] font-semibold truncate flex items-center space-x-1 hover:opacity-85 transition ${colorClass}`}
                        title={`${ev.courseTitle}: ${ev.title}`}
                      >
                        {ev.kind === 'quiz' ? (
                          <HelpCircle className="w-3 h-3 shrink-0" />
                        ) : (
                          <FileText className="w-3 h-3 shrink-0" />
                        )}
                        <span className="truncate">{ev.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Agenda list for selected month */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6">
        <h2 className="text-base font-extrabold text-slate-900 mb-4">
          Danh sách hạn nộp trong Tháng {currentMonth.getMonth() + 1}/{currentMonth.getFullYear()} ({monthEvents.length})
        </h2>

        {monthEvents.length === 0 ? (
          <p className="text-sm text-slate-500">
            Không có bài tập hay bài Quiz nào có hạn nộp trong tháng này.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {monthEvents.map((ev) => (
              <button
                key={`list-${ev.kind}-${ev.id}`}
                type="button"
                onClick={() => openItem(ev)}
                className="w-full text-left py-3.5 hover:bg-slate-50 px-3 rounded-xl transition flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      ev.kind === 'quiz'
                        ? 'bg-violet-50 text-violet-600'
                        : 'bg-indigo-50 text-indigo-600'
                    }`}
                  >
                    {ev.kind === 'quiz' ? (
                      <HelpCircle className="w-4 h-4" />
                    ) : (
                      <FileText className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">
                      {ev.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {ev.courseTitle} · {ev.kind === 'quiz' ? 'Quiz' : 'Bài tập'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 shrink-0">
                  <span className="text-xs text-slate-500">
                    {ev.dueDate
                      ? new Date(ev.dueDate).toLocaleString('vi-VN')
                      : ''}
                  </span>
                  {ev.status === 'passed' ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Đạt ({ev.score}/{ev.maxScore})
                    </span>
                  ) : ev.status === 'submitted' ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      <Clock className="w-3 h-3 mr-1" />
                      Đã nộp
                    </span>
                  ) : ev.status === 'overdue' ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      Quá hạn
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Cần làm
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentCalendar;
