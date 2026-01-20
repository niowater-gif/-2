
import React, { useState, useRef, useEffect } from 'react';
import { generateSchoolRecord } from '../services/geminiService';
import { countBytes } from '../utils/byteCounter';
import { extractTextFromFile } from '../utils/fileParser';
import { maskName } from '../utils/formatters';
import { RecordType } from '../types';

interface IndividualWriterProps {
  isPrivacyMode: boolean;
}

// 통합 공유 키
const STORAGE_KEY_SHARED_TYPE = 'neis_shared_active_record_type';
const STORAGE_KEY_NAME = 'neis_indiv_last_name';
const STORAGE_KEY_ACT = 'neis_indiv_last_act';
const STORAGE_KEY_KEY = 'neis_indiv_last_key';

const IndividualWriter: React.FC<IndividualWriterProps> = ({ isPrivacyMode }) => {
  const [name, setName] = useState(() => localStorage.getItem(STORAGE_KEY_NAME) || '');
  const [activities, setActivities] = useState(() => localStorage.getItem(STORAGE_KEY_ACT) || '');
  const [keywords, setKeywords] = useState(() => localStorage.getItem(STORAGE_KEY_KEY) || '');
  
  const [recordType, setRecordType] = useState<RecordType>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_SHARED_TYPE);
    return (saved as RecordType) || RecordType.AUTONOMOUS;
  });
  
  const [instructions, setInstructions] = useState('');
  const [examples, setExamples] = useState('');
  const [result, setResult] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isParsingInst, setIsParsingInst] = useState(false);
  const [isParsingEx, setIsParsingEx] = useState(false);
  const [error, setError] = useState('');
  const [isNameFocused, setIsNameFocused] = useState(false);

  const instFileRef = useRef<HTMLInputElement>(null);
  const exFileRef = useRef<HTMLInputElement>(null);

  const getSharedKeys = (type: RecordType) => ({
    inst: `neis_shared_inst_${type}`,
    ex: `neis_shared_ex_${type}`
  });

  useEffect(() => {
    const keys = getSharedKeys(recordType);
    const savedInst = localStorage.getItem(keys.inst);
    const savedEx = localStorage.getItem(keys.ex);
    
    setInstructions(savedInst || '');
    setExamples(savedEx || '');
    localStorage.setItem(STORAGE_KEY_SHARED_TYPE, recordType);
  }, [recordType]);

  useEffect(() => { localStorage.setItem(STORAGE_KEY_NAME, name); }, [name]);
  useEffect(() => { localStorage.setItem(STORAGE_KEY_ACT, activities); }, [activities]);
  useEffect(() => { localStorage.setItem(STORAGE_KEY_KEY, keywords); }, [keywords]);

  const handleInstructionChange = (val: string) => {
    setInstructions(val);
    localStorage.setItem(getSharedKeys(recordType).inst, val);
  };

  const handleExampleChange = (val: string) => {
    setExamples(val);
    localStorage.setItem(getSharedKeys(recordType).ex, val);
  };

  const handleGenerate = async (isRefine: boolean = false) => {
    if (!name || !activities) {
      alert('이름과 활동 내용을 입력해주세요.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const text = await generateSchoolRecord(
        name, 
        activities, 
        keywords, 
        instructions, 
        recordType, 
        examples,
        isRefine ? result : "",
        isRefine ? feedback : ""
      );
      setResult(text);
      if (isRefine) setFeedback('');
    } catch (err) {
      setError('생성 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'inst' | 'ex') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === 'inst') setIsParsingInst(true);
    else setIsParsingEx(true);
    try {
      const extractedText = await extractTextFromFile(file);
      if (target === 'inst') handleInstructionChange(instructions ? `${instructions}\n\n${extractedText}` : extractedText);
      else handleExampleChange(examples ? `${examples}\n\n${extractedText}` : extractedText);
    } catch (err: any) {
      alert(err.message || '파일 오류');
    } finally {
      setIsParsingInst(false);
      setIsParsingEx(false);
    }
  };

  const byteCount = countBytes(result);
  const maxBytes = recordType === RecordType.CAREER ? 2100 : 1500;
  const isOverLimit = byteCount > maxBytes;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-semibold text-slate-800">기록 정보 입력</h2>
            <div className="flex bg-slate-100 p-1 rounded-lg">
              {Object.values(RecordType).map((type) => (
                <button
                  key={type}
                  onClick={() => setRecordType(type)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                    recordType === type ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 mb-1">
                학생 이름
                {isPrivacyMode && <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100">보안 모드 활성</span>}
              </label>
              <input
                type="text"
                value={isPrivacyMode && !isNameFocused ? maskName(name) : name}
                onChange={(e) => setName(e.target.value)}
                onFocus={() => setIsNameFocused(true)}
                onBlur={() => setIsNameFocused(false)}
                placeholder="홍길동"
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 outline-none transition-all ${
                  isPrivacyMode && !isNameFocused ? 'bg-slate-50 border-slate-200 text-slate-500 italic' : 'border-slate-300 focus:ring-blue-500'
                }`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {recordType === RecordType.BEHAVIORAL ? '행동 관찰 기록' : '활동 내용 (구체적으로)'}
              </label>
              <textarea
                value={activities}
                onChange={(e) => setActivities(e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">키워드 및 강조사항</label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-bold text-green-800">[{recordType}] 참고 예시 자료</label>
                  <button onClick={() => exFileRef.current?.click()} className="text-[11px] text-green-600 hover:underline">파일 추가</button>
                  <input type="file" ref={exFileRef} className="hidden" accept=".pdf,.docx,.doc,.txt" onChange={(e) => handleFileUpload(e, 'ex')} />
                </div>
                <textarea
                  value={examples}
                  onChange={(e) => handleExampleChange(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-green-200 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm bg-green-50/10"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-bold text-blue-800">[{recordType}] 작성 지침</label>
                  <button onClick={() => instFileRef.current?.click()} className="text-[11px] text-blue-600 hover:underline">파일 추가</button>
                  <input type="file" ref={instFileRef} className="hidden" accept=".pdf,.docx,.doc,.txt" onChange={(e) => handleFileUpload(e, 'inst')} />
                </div>
                <textarea
                  value={instructions}
                  onChange={(e) => handleInstructionChange(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-blue-50/10"
                />
              </div>
            </div>

            <button
              onClick={() => handleGenerate(false)}
              disabled={isLoading}
              className={`w-full py-3 px-4 rounded-lg font-bold text-white transition-all shadow-md ${
                isLoading ? 'bg-slate-400' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isLoading ? 'AI 작성 중...' : `AI ${recordType} 신규 생성`}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-6 flex flex-col">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-full flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-slate-800">생성 결과</h2>
            <div className="flex items-center gap-3">
              <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${isOverLimit ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                {byteCount} / {maxBytes} bytes
              </span>
            </div>
          </div>
          <div className="flex-grow flex flex-col gap-4">
            {result ? (
              <>
                <textarea
                  value={result}
                  onChange={(e) => setResult(e.target.value)}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm leading-relaxed min-h-[300px] flex-grow resize-none outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
                <div className="mt-auto pt-4 border-t border-slate-100">
                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="추가 수정 사항 (예: 리더십 강조)"
                      className="flex-grow px-3 py-2 text-sm border border-amber-200 rounded-lg outline-none bg-amber-50/30"
                      onKeyDown={(e) => e.key === 'Enter' && handleGenerate(true)}
                    />
                    <button onClick={() => handleGenerate(true)} className="px-4 py-2 bg-amber-500 text-white rounded-lg text-sm font-bold">재작성</button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 border-2 border-dashed border-slate-100 rounded-lg p-8 text-center italic">
                내용 입력 후 생성 버튼을 눌러주세요.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IndividualWriter;
