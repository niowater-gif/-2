
/**
 * 학생 이름을 마스킹 처리합니다.
 * @param name 원본 이름
 * @returns 마스킹된 이름 (예: 홍길동 -> 홍*동, 홍길 -> 홍*, 남궁민수 -> 남**수)
 */
export const maskName = (name: string): string => {
  if (!name || name.trim() === '') return '';
  const trimmed = name.trim();
  const len = trimmed.length;

  if (len === 1) return '*';
  if (len === 2) return trimmed[0] + '*';
  
  // 3자 이상: 첫 글자와 마지막 글자 제외하고 중간 마스킹
  return trimmed[0] + '*'.repeat(len - 2) + trimmed[len - 1];
};
