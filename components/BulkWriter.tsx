
import React, { useState, useRef, useEffect } from 'react';
import { StudentInfo, RecordType } from '../types';
import { generateSchoolRecord } from '../services/geminiService';
import { countBytes } from '../utils/byteCounter';
import { extractTextFromFile } from '../utils/fileParser';
import { maskName } from '../utils/formatters';

interface BulkWriterProps {
  isPrivacyMode: boolean;
}

const STORAGE_KEY_SHARED_TYPE = 'neis_shared_active_record_type';
const STORAGE_KEY_STUDENTS = 'neis_bulk_student_list';

const BulkWriter: React.FC<BulkWriterProps> = ({ isPrivacyMode }) => {
  const [students, setStudents] = useState<StudentInfo[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_STUDENTS);
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });
  
  const [globalInstruction, setGlobalInstruction] = useState('');
  const [globalExample, setGlobalExample] = useState('');
  const [editingFeedbackId, setEditingFeedbackId] = useState<string | null>(null);
  const [recordType, setRecordType] = useState<RecordType>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_SHARED_TYPE);
    return (saved as RecordType) || RecordType.AUTONOMOUS;
  });
  const [focusedNameId, setFocusedNameId] = useState<string | null>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [isParsingInst, setIsParsingInst] = useState(false);
  const [isParsingEx, setIsParsingEx] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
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
    setGlobalInstruction(savedInst || '');
    setGlobalExample(savedEx || '');
    localStorage.setItem(STORAGE_KEY_SHARED_TYPE, recordType);
  }, [recordType]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(students));
  }, [students]);

  const handleGlobalInstructionChange = (val: string) => {
    setGlobalInstruction(val);
    localStorage.setItem(getSharedKeys(recordType).inst, val);
  };

  const handleGlobalExampleChange = (val: string) => {
    setGlobalExample(val);
    localStorage.setItem(getSharedKeys(recordType).ex, val);
  };

  const handleAddRow = () => {
    const newStudent: StudentInfo = {
      id: Math.random().toString(36).substr(2, 9),
      name: '',
      activities: '',
      keywords: '',
      feedback: '',
    };
    setStudents(prev => [...prev, newStudent]);
  };

  const handleUpdateStudent = (id: string, field: keyof StudentInfo, value: string) => {
    setStudents(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleRemoveStudent = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (window.confirm('삭제하시겠습니까?')) setStudents(prev => prev.filter(s => s.id !== id));
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.preventDefault();
    if (students.length === 0) return;
    if (window.confirm('전체 삭제하시겠습니까?')) setStudents([]);
  };

  const parseCSV = (text: string) => {
    const result: string[][] = [];
    let row: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1];
      if (inQuotes) {
        if (char === '"' && nextChar === '"') { current += '"'; i++; }
        else if (char === '"') inQuotes = false;
        else current += char;
      } else {
        if (char === '"') inQuotes = true;
        else if (char === ',') { row.push(current.trim()); current = ''; }
        else if (char === '\n' || char === '\r') {
          row.push(current.trim());
          if (row.length > 0 && row.some(cell => cell !== '')) result.push(row);
          row = []; current = '';
          if (char === '\r' && nextChar === '\n') i++;
        } else current += char;
      }
    }
    if (current || row.length > 0) {
      row.push(current.trim());
      if (row.some(cell => cell !== '')) result.push(row);
    }
    return result;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const allRows = parseCSV(text);
      const newStudents: StudentInfo[] = allRows.slice(1).map(columns => ({
        id: Math.random().toString(36).substr(2, 9),
        name: columns[0] || '',
        activities: columns[1] || '',
        keywords: columns[2] || '',
        feedback: '',
      }));
      setStudents(prev => [...prev, ...newStudents]);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processBatch = async () => {
    const validStudents = students.filter(s => s.name && s.activities && !s.generatedText);
    if (validStudents.length === 0) return;
    setIsProcessing(true);
    for (const student of validStudents) {
      setStudents(prev => prev.map(s => s.id === student.id ? { ...s, isGenerating: true } : s));
      try {
        const text = await generateSchoolRecord(student.name, student.activities, student.keywords, globalInstruction, recordType, globalExample);
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, generatedText: text, isGenerating: false } : s));
      } catch (err) {
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, generatedText: '에러', isGenerating: false } : s));
      }
    }
    setIsProcessing(false);
  };

  const handleRefineStudent = async (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student || !student.feedback) return;
    setStudents(prev => prev.map(s => s.id === studentId ? { ...s, isGenerating: true } : s));
    try {
      const text = await generateSchoolRecord(student.name, student.activities, student.keywords, globalInstruction, recordType, globalExample, student.generatedText || "", student.feedback);
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, generatedText: text, isGenerating: false, feedback: '' } : s));
      setEditingFeedbackId(null);
    } catch (err) {
      setStudents(prev => prev.map(s => s.id === studentId ? { ...s, isGenerating: false } : s));
    }
  };

  const maxBytes = recordType === RecordType.CAREER ? 2100 : 1500;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-800">일괄 작성 리스트</h2>
            <div className="flex bg-slate-100 p-1 rounded-lg">
              {Object.values(RecordType).map((type) => (
                <button
                  key={type}
                  onClick={() => setRecordType(type)}
                  className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                    recordType === type ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
          <button onClick={handleClearAll} className="text-xs text-red-500 font-bold px-3 py-1.5 bg-red-50 rounded-lg">전체 비우기</button>
        </div>

        <div className="flex flex-col lg:flex-row justify-between items-center gap-4 border-t border-slate-50 pt-4">
          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-white text-slate-700 text-sm font-bold rounded-md border border-slate-200">CSV 업로드</button>
            <input type="file" accept=".csv" onChange={handleFileUpload} ref={fileInputRef} className="hidden" />
            <button onClick={handleAddRow} className="px-4 py-2 bg-white text-blue-600 text-sm font-bold rounded-md border border-blue-200">학생 추가</button>
          </div>
          <button onClick={processBatch} disabled={isProcessing} className="w-full lg:w-auto px-6 py-2.5 bg-blue-600 text-white font-bold rounded-lg shadow-md">
            {isProcessing ? 'AI 작성 중...' : '일괄 AI 생성 시작'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-in fade-in duration-500">
        {students.length === 0 ? (
          <div className="col-span-full py-20 bg-white rounded-xl border-2 border-dashed border-slate-100 flex flex-col items-center justify-center text-slate-400 italic">학생을 추가하세요.</div>
        ) : (
          students.map((student) => (
            <div key={student.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4 hover:shadow-md transition-all group relative">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isPrivacyMode ? 'bg-blue-50 text-blue-500' : 'bg-slate-100 text-slate-500'}`}>
                    {isPrivacyMode ? (
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>
                    )}
                  </div>
                  <input 
                    type="text" 
                    value={isPrivacyMode && focusedNameId !== student.id ? maskName(student.name) : student.name} 
                    onChange={(e) => handleUpdateStudent(student.id, 'name', e.target.value)} 
                    onFocus={() => setFocusedNameId(student.id)}
                    onBlur={() => setFocusedNameId(null)}
                    placeholder="성함" 
                    className={`bg-transparent border-none focus:ring-0 text-sm font-bold w-24 outline-none ${isPrivacyMode && focusedNameId !== student.id ? 'text-blue-600/60 italic' : 'text-slate-800'}`} 
                  />
                </div>
                <button onClick={(e) => handleRemoveStudent(e, student.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
              </div>
              <div className="space-y-3">
                <textarea value={student.activities} onChange={(e) => handleUpdateStudent(student.id, 'activities', e.target.value)} rows={3} placeholder="활동 내용" className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none" />
                <input type="text" value={student.keywords} onChange={(e) => handleUpdateStudent(student.id, 'keywords', e.target.value)} placeholder="키워드" className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 text-xs" />
              </div>
              <div className="pt-2 border-t border-slate-50">
                {student.isGenerating ? (
                  <div className="h-20 flex flex-col items-center justify-center text-[10px] text-blue-500 font-bold animate-pulse">작성 중...</div>
                ) : student.generatedText ? (
                  <div className="space-y-2">
                    <textarea value={student.generatedText} onChange={(e) => handleUpdateStudent(student.id, 'generatedText', e.target.value)} rows={4} className="w-full text-[11px] p-2 bg-white border border-slate-200 rounded-lg resize-none" />
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-slate-400">{countBytes(student.generatedText)} bytes</span>
                      <button onClick={() => setEditingFeedbackId(student.id)} className="text-amber-600 font-bold">수정 요청</button>
                    </div>
                  </div>
                ) : <div className="h-10 flex items-center justify-center text-[10px] text-slate-300">작성 대기 중</div>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default BulkWriter;
