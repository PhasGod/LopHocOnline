export interface Scale4Result {
  gpa4: number;
  letterGrade: string;
  isPassed: boolean;
}

/**
 * Chuẩn hóa điểm bất kỳ về thang điểm 10 (làm tròn 2 chữ số thập phân)
 */
export const convertToScale10 = (score: number, maxScore: number): number => {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 0;
  }
  const normalized = (score / maxScore) * 10;
  return Math.round(normalized * 100) / 100;
};

/**
 * Quy đổi điểm thang 10 sang thang điểm 4 & điểm chữ theo chuẩn đại học Việt Nam
 * >= 8.5 -> 4.0 (A)
 * >= 8.0 -> 3.5 (B+)
 * >= 7.0 -> 3.0 (B)
 * >= 6.5 -> 2.5 (C+)
 * >= 5.5 -> 2.0 (C)
 * >= 5.0 -> 1.5 (D+)
 * >= 4.0 -> 1.0 (D)
 * < 4.0  -> 0.0 (F - Không đạt)
 */
export const convertScale10ToScale4 = (score10: number): Scale4Result => {
  if (score10 >= 8.5) {
    return { gpa4: 4.0, letterGrade: 'A', isPassed: true };
  }
  if (score10 >= 8.0) {
    return { gpa4: 3.5, letterGrade: 'B+', isPassed: true };
  }
  if (score10 >= 7.0) {
    return { gpa4: 3.0, letterGrade: 'B', isPassed: true };
  }
  if (score10 >= 6.5) {
    return { gpa4: 2.5, letterGrade: 'C+', isPassed: true };
  }
  if (score10 >= 5.5) {
    return { gpa4: 2.0, letterGrade: 'C', isPassed: true };
  }
  if (score10 >= 5.0) {
    return { gpa4: 1.5, letterGrade: 'D+', isPassed: true };
  }
  if (score10 >= 4.0) {
    return { gpa4: 1.0, letterGrade: 'D', isPassed: true };
  }
  return { gpa4: 0.0, letterGrade: 'F', isPassed: false };
};

/**
 * Lấy ngưỡng điểm đạt của bài tập (mặc định 40% của maxScore)
 */
export const getEffectivePassingScore = (
  maxScore: number,
  passingScore?: number
): number => {
  if (typeof passingScore === 'number' && !Number.isNaN(passingScore) && passingScore >= 0) {
    return passingScore;
  }
  return Math.round(maxScore * 0.4 * 100) / 100;
};

/**
 * Giới hạn điểm tối đa khi nộp trễ (còn 90% maxScore)
 */
export const getLateMaxScore = (maxScore: number): number => {
  return Math.round(maxScore * 0.9 * 100) / 100;
};

/**
 * Kiểm tra bài nộp đã đạt hay chưa dựa trên điểm chấm và ngưỡng đạt của bài tập
 */
export const isAssignmentPassed = (
  grade: number | undefined | null,
  maxScore: number,
  passingScore?: number
): boolean => {
  if (typeof grade !== 'number' || Number.isNaN(grade)) {
    return false;
  }
  return grade >= getEffectivePassingScore(maxScore, passingScore);
};
