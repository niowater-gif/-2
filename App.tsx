
import React, { useState, useEffect } from 'react';
import { TabType } from './types';
import Layout from './components/Layout';
import IndividualWriter from './components/IndividualWriter';
import BulkWriter from './components/BulkWriter';

const STORAGE_KEY_TAB = 'neis_active_tab';
const STORAGE_KEY_PRIVACY = 'neis_privacy_mode';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_TAB);
    return (saved as TabType) || TabType.INDIVIDUAL;
  });

  const [isPrivacyMode, setIsPrivacyMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_PRIVACY);
    return saved === 'true';
  });

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    localStorage.setItem(STORAGE_KEY_TAB, tab);
  };

  const handlePrivacyToggle = (val: boolean) => {
    setIsPrivacyMode(val);
    localStorage.setItem(STORAGE_KEY_PRIVACY, String(val));
  };

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={handleTabChange}
      isPrivacyMode={isPrivacyMode}
      setIsPrivacyMode={handlePrivacyToggle}
    >
      <div className="animate-in fade-in duration-500">
        {activeTab === TabType.INDIVIDUAL ? (
          <IndividualWriter isPrivacyMode={isPrivacyMode} />
        ) : (
          <BulkWriter isPrivacyMode={isPrivacyMode} />
        )}
      </div>
    </Layout>
  );
};

export default App;
