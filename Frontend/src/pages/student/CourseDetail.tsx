import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import type { Course, Assignment, Material, Submission } from '../../types';
import {
  BookOpen,
  FileText,
  Video,
  Download,
  ExternalLink,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Loader2,
  User as UserIcon,
  ChevronRight,
  Award,
  PlayCircle,
  Layers,
} from 'lucide-react';

/**
 * Trích xuất link nhúng YouTube từ nhiều định dạng URL khác nhau
 */
const getYouTubeEmbedUrl = (url?: string): string | null => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}?rel=0`;
  }
  return null;
};

export const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissionMap, setSubmissionMap] = useState<Record<string, Submission | null>>({});

  const [activeTab, setActiveTab] = useState<'materials' | 'assignments'>('materials');
  const [selectedMaterialIndex, setSelectedMaterialIndex] = useState<number>(0);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime] = useState<number>(() => Date.now());

  // 1. Tải thông tin khóa học và danh sách bài tập
  useEffect(() => {
    let isMounted = true;

    const fetchCourseData = async () => {
      if (!id) return;
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const [courseData, assignmentList] = await Promise.all([
          studentApi.getCourseById(id),
          studentApi.getAssignments(id),
        ]);

        if (isMounted) {
          setCourse(courseData);
          setAssignments(assignmentList);
        }

        // Tải trạng thái nộp bài của sinh viên cho các bài tập
        if (assignmentList.length > 0) {
          const map: Record<string, Submission | null> = {};
          await Promise.all(
            assignmentList.map(async (asm) => {
              try {
                const sub = await studentApi.getMySubmission(asm._id);
                map[asm._id] = sub;
              } catch {
                map[asm._id] = null;
              }
            })
          );
          if (isMounted) {
            setSubmissionMap(map);
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải chi tiết khóa học:', err);
        if (isMounted) {
          setErrorMessage('Không thể tải thông tin khóa học. Vui lòng kiểm tra lại liên kết hoặc thử lại sau!');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchCourseData();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="mt-4 text-sm font-medium text-slate-500">Đang tải nội dung khóa học...</p>
      </div>
    );
  }

  if (errorMessage || !course) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Không tìm thấy khóa học</h2>
        <p className="mt-2 text-sm text-slate-500">{errorMessage || 'Khóa học này không tồn tại hoặc đã bị xóa.'}</p>
        <div className="mt-6 flex justify-center space-x-3">
          <button
            onClick={() => navigate('/my-courses')}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
          >
            Quay lại khóa học của tôi
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  const categoryName = typeof course.category === 'object' ? course.category?.name : 'Chung';
  const teacherName = typeof course.teacher === 'object' ? course.teacher?.name : 'Giảng viên';
  const materials = course.materials || [];
  const selectedMaterial: Material | undefined = materials[selectedMaterialIndex];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Breadcrumb & Nút quay lại */}
      <div className="mb-6 flex items-center space-x-2 text-xs sm:text-sm text-slate-500">
        <Link to="/my-courses" className="hover:text-indigo-600 transition flex items-center">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Khóa học của tôi
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold truncate max-w-xs sm:max-w-md">{course.title}</span>
      </div>

      {/* Course Header Banner */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          <div className="flex-1">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 mb-3">
              <Layers className="w-3.5 h-3.5" />
              <span>{categoryName}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              {course.title}
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-3xl">
              {course.description}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-500">
              <div className="flex items-center font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <UserIcon className="w-4 h-4 mr-1.5 text-slate-400" />
                <span>Giảng viên: <strong className="text-slate-700">{teacherName}</strong></span>
              </div>
              <div className="flex items-center font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <FileText className="w-4 h-4 mr-1.5 text-indigo-500" />
                <span>{materials.length} Bài học</span>
              </div>
              <div className="flex items-center font-medium bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                <Award className="w-4 h-4 mr-1.5 text-violet-500" />
                <span>{assignments.length} Bài tập</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation Switcher */}
        <div className="mt-8 pt-6 border-t border-slate-100 flex space-x-3">
          <button
            onClick={() => setActiveTab('materials')}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 shadow-sm ${
              activeTab === 'materials'
                ? 'bg-indigo-600 text-white shadow-indigo-200 shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Nội dung bài học ({materials.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('assignments')}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 shadow-sm ${
              activeTab === 'assignments'
                ? 'bg-indigo-600 text-white shadow-indigo-200 shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Bài tập ({assignments.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: NỘI DUNG BÀI HỌC (MATERIALS) */}
      {activeTab === 'materials' && (
        <div className="animate-fadeIn">
          {materials.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mx-auto text-indigo-500 mb-4">
                <BookOpen className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Chưa có bài học nào</h3>
              <p className="mt-1 text-sm text-slate-500">
                Giảng viên đang biên soạn nội dung và tài liệu cho khóa học này. Hãy quay lại sau nhé!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* CỘT TRÁI: KHU VỰC HIỂN THỊ NỘI DUNG BÀI HỌC ĐANG CHỌN (8 cols) */}
              <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8">
                {selectedMaterial ? (
                  <div>
                    {/* Header bài học đang xem */}
                    <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100">
                      <div>
                        <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                          Bài học {selectedMaterialIndex + 1} / {materials.length}
                        </span>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">
                          {selectedMaterial.title}
                        </h2>
                      </div>

                      {/* Badge loại bài học */}
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
                        {selectedMaterial.type === 'video_link' && (
                          <>
                            <Video className="w-3.5 h-3.5 mr-1 text-rose-500" />
                            Video
                          </>
                        )}
                        {selectedMaterial.type === 'pdf' && (
                          <>
                            <FileText className="w-3.5 h-3.5 mr-1 text-indigo-500" />
                            Tài liệu PDF
                          </>
                        )}
                        {selectedMaterial.type === 'reading' && (
                          <>
                            <BookOpen className="w-3.5 h-3.5 mr-1 text-emerald-500" />
                            Bài đọc
                          </>
                        )}
                      </span>
                    </div>

                    {/* VÙNG HIỂN THỊ CHI TIẾT THEO TYPE */}
                    {/* 1. Nếu là video_link */}
                    {selectedMaterial.type === 'video_link' && (
                      <div>
                        {(() => {
                          const embedUrl = getYouTubeEmbedUrl(selectedMaterial.contentUrl);
                          return embedUrl ? (
                            <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-lg bg-black">
                              <iframe
                                src={embedUrl}
                                title={selectedMaterial.title}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          ) : selectedMaterial.contentUrl ? (
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
                              <Video className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                              <p className="text-sm font-semibold text-slate-700">Video liên kết ngoài</p>
                              <a
                                href={selectedMaterial.contentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-4 inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
                              >
                                <span>Mở xem video</span>
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            </div>
                          ) : (
                            <p className="text-sm text-slate-500 italic">Chưa có liên kết video cho bài học này.</p>
                          );
                        })()}

                        {selectedMaterial.body && (
                          <div className="mt-6 pt-6 border-t border-slate-100">
                            <h4 className="text-sm font-bold text-slate-800 mb-2">Ghi chú bài giảng:</h4>
                            <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/70 p-4 rounded-xl border border-slate-100">
                              {selectedMaterial.body}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 2. Nếu là pdf */}
                    {selectedMaterial.type === 'pdf' && (
                      <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-8 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4 shadow-inner">
                          <FileText className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">{selectedMaterial.title}</h3>
                        <p className="mt-1 text-sm text-slate-500">Tài liệu học tập định dạng PDF</p>

                        {selectedMaterial.contentUrl ? (
                          <div className="mt-6 flex flex-wrap justify-center gap-3">
                            <a
                              href={selectedMaterial.contentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-200 transition"
                            >
                              <ExternalLink className="w-4 h-4" />
                              <span>Xem tài liệu PDF</span>
                            </a>

                            <a
                              href={selectedMaterial.contentUrl}
                              download
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                            >
                              <Download className="w-4 h-4" />
                              <span>Tải về máy</span>
                            </a>
                          </div>
                        ) : (
                          <p className="mt-4 text-xs text-slate-400 italic">Đường dẫn tệp PDF chưa được cấu hình.</p>
                        )}

                        {selectedMaterial.body && (
                          <div className="mt-6 text-left border-t border-slate-100 pt-6">
                            <h4 className="text-sm font-bold text-slate-800 mb-2">Hướng dẫn tham khảo tài liệu:</h4>
                            <p className="text-sm text-slate-600 whitespace-pre-line bg-white p-4 rounded-xl border border-slate-100">
                              {selectedMaterial.body}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. Nếu là reading */}
                    {selectedMaterial.type === 'reading' && (
                      <div className="bg-slate-50/60 rounded-2xl p-6 sm:p-8 border border-slate-200/80">
                        <div className="flex items-center space-x-2 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-4">
                          <BookOpen className="w-4 h-4" />
                          <span>Nội dung bài đọc chi tiết</span>
                        </div>
                        <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed whitespace-pre-line text-sm sm:text-base font-normal">
                          {selectedMaterial.body || selectedMaterial.contentUrl || 'Nội dung bài đọc đang được cập nhật...'}
                        </div>
                      </div>
                    )}

                    {/* Thanh điều hướng bài tiếp theo / bài trước */}
                    <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
                      <button
                        disabled={selectedMaterialIndex === 0}
                        onClick={() => setSelectedMaterialIndex((prev) => Math.max(0, prev - 1))}
                        className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition"
                      >
                        ← Bài trước
                      </button>

                      <span className="text-xs text-slate-400 font-medium">
                        {selectedMaterialIndex + 1} / {materials.length}
                      </span>

                      <button
                        disabled={selectedMaterialIndex === materials.length - 1}
                        onClick={() =>
                          setSelectedMaterialIndex((prev) => Math.min(materials.length - 1, prev + 1))
                        }
                        className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition"
                      >
                        Bài tiếp theo →
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-slate-500 py-12">Chọn một bài học từ danh sách bên phải để bắt đầu.</p>
                )}
              </div>

              {/* CỘT PHẢI: DANH SÁCH DANH MỤC BÀI HỌC (4 cols) */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sticky top-24">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                  <h3 className="font-bold text-slate-800 text-base">Danh sách bài học</h3>
                  <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
                    {materials.length} bài
                  </span>
                </div>

                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {materials.map((m, idx) => {
                    const isSelected = selectedMaterialIndex === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => setSelectedMaterialIndex(idx)}
                        className={`w-full text-left p-3.5 rounded-2xl flex items-center space-x-3 transition-all duration-150 ${
                          isSelected
                            ? 'bg-indigo-50 border border-indigo-200 text-indigo-900 shadow-sm'
                            : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {idx + 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate leading-tight">{m.title}</p>
                          <div className="flex items-center space-x-1.5 mt-1 text-[11px] text-slate-400 capitalize">
                            {m.type === 'video_link' && <Video className="w-3 h-3 text-rose-500" />}
                            {m.type === 'pdf' && <FileText className="w-3 h-3 text-indigo-500" />}
                            {m.type === 'reading' && <BookOpen className="w-3 h-3 text-emerald-500" />}
                            <span>{m.type === 'video_link' ? 'Video bài giảng' : m.type === 'pdf' ? 'Tài liệu PDF' : 'Bài đọc'}</span>
                          </div>
                        </div>

                        {isSelected && <PlayCircle className="w-4 h-4 text-indigo-600 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BÀI TẬP (ASSIGNMENTS) */}
      {activeTab === 'assignments' && (
        <div className="animate-fadeIn">
          {assignments.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center mx-auto text-amber-500 mb-4 shadow-inner">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Chưa có bài tập nào</h3>
              <p className="mt-1 text-sm text-slate-500">
                Hiện tại khóa học này chưa có bài tập được giao. Bạn hãy ôn luyện các tài liệu bài học nhé!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-slate-600">
                  Tổng số {assignments.length} bài tập cần thực hiện
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {assignments.map((asm) => {
                  const submission = submissionMap[asm._id];
                  const hasSubmitted = !!submission;
                  const isGraded = submission && typeof submission.grade === 'number';
                  const dueDate = asm.dueDate ? new Date(asm.dueDate) : null;
                  const isOverdue = dueDate ? dueDate.getTime() < currentTime : false;

                  return (
                    <div
                      key={asm._id}
                      onClick={() => navigate(`/assignments/${asm._id}`)}
                      className="group bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-300 p-6 flex flex-col justify-between hover:shadow-xl hover:shadow-indigo-50/60 transition-all duration-200 cursor-pointer relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <h3 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition-colors line-clamp-1">
                          {asm.title}
                        </h3>

                        {/* Huy hiệu trạng thái nộp bài */}
                        {hasSubmitted ? (
                          isGraded ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                              Đã chấm: {submission.grade}/{asm.maxScore}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 flex-shrink-0">
                              <Clock className="w-3.5 h-3.5 mr-1" />
                              Đã nộp bài
                            </span>
                          )
                        ) : (
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold flex-shrink-0 ${
                              isOverdue
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            <AlertCircle className="w-3.5 h-3.5 mr-1" />
                            {isOverdue ? 'Quá hạn nộp' : 'Chưa nộp'}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-slate-500 line-clamp-2 mb-6">
                        {asm.instructions || 'Không có hướng dẫn cụ thể cho bài tập này.'}
                      </p>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1 text-slate-400" />
                          <span>
                            Hạn nộp:{' '}
                            <strong className="text-slate-700">
                              {dueDate ? dueDate.toLocaleString('vi-VN') : 'Không giới hạn'}
                            </strong>
                          </span>
                        </div>

                        <div className="flex items-center font-bold text-indigo-600 group-hover:translate-x-1 transition-transform">
                          <span>{hasSubmitted ? 'Xem bài nộp' : 'Làm bài'}</span>
                          <ChevronRight className="w-4 h-4 ml-0.5" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CourseDetail;
