
import React from 'react';
import { TabType } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  isPrivacyMode: boolean;
  setIsPrivacyMode: (val: boolean) => void;
}

const Layout: React.FC<LayoutProps> = ({ 
  children, 
  activeTab, 
  setActiveTab, 
  isPrivacyMode, 
  setIsPrivacyMode 
}) => {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b sticky top-0 z-20 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">A</div>
              <h1 className="text-lg font-bold text-slate-800 hidden sm:block">생활기록부 AI 어시스턴트</h1>
              <h1 className="text-lg font-bold text-slate-800 sm:hidden">AI 생기부</h1>
            </div>
            
            <div className="flex items-center gap-4">
              <nav className="flex space-x-1 bg-slate-100 p-1 rounded-lg">
                <button
                  onClick={() => setActiveTab(TabType.INDIVIDUAL)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                    activeTab === TabType.INDIVIDUAL
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  개별 작성
                </button>
                <button
                  onClick={() => setActiveTab(TabType.BULK)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                    activeTab === TabType.BULK
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  일괄 작성
                </button>
              </nav>

              <button
                onClick={() => setIsPrivacyMode(!isPrivacyMode)}
                title={isPrivacyMode ? "보안 모드 해제" : "보안 모드 실행 (이름 마스킹)"}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${
                  isPrivacyMode 
                    ? 'bg-blue-600 border-blue-600 text-white' 
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                {isPrivacyMode ? (
                  <>
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                    <span className="text-[11px] font-bold">보안 ON</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                    <span className="text-[11px] font-bold">보안 OFF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="flex-grow max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      <footer className="bg-slate-50 border-t py-10 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span> 개인정보 보호
              </h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                본 앱은 학생의 실명을 서버로 전송하지 않으며, [학생]으로 치환하여 처리합니다. 입력된 데이터는 브라우저 종료 시 즉시 파기됩니다.
              </p>
            </div>
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span> 기재 책임
              </h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                AI가 생성한 문장은 참고용 초안입니다. 사실 관계 확인 및 최종 기재 내용에 대한 책임은 작성자(교사) 본인에게 있습니다.
              </p>
            </div>
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> 규정 준수
              </h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                생성된 문장이 교육부의 당해 연도 '학교생활기록부 기재 요령'에 부합하는지 반드시 최종 검토하시기 바랍니다.
              </p>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-slate-200 text-center">
            <p className="text-xs text-slate-400 font-medium italic">
              &copy; 2024 NEIS 생활기록부 AI 어시스턴트. 학생 정보 보호와 공정한 기록 문화를 지향합니다.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
