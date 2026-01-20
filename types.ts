
export interface StudentInfo {
  id: string;
  name: string;
  activities: string;
  keywords: string;
  generatedText?: string;
  isGenerating?: boolean;
  feedback?: string; // 추가된 피드백 필드
}

export enum TabType {
  INDIVIDUAL = 'INDIVIDUAL',
  BULK = 'BULK',
}

export enum RecordType {
  AUTONOMOUS = '자율활동',
  CAREER = '진로활동',
  BEHAVIORAL = '행동발달(행특)',
}

export interface GenerationConfig {
  tone: string;
  maxLength: number; // Bytes
}
