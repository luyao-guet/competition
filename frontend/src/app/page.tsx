'use client';

import { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import UploadPanel from '@/components/UploadPanel';
import FilterPanel from '@/components/FilterPanel';
import ScoringPanel from '@/components/ScoringPanel';
import ExportPanel from '@/components/ExportPanel';
import StatisticsPanel from '@/components/StatisticsPanel';
import SettingsPanel from '@/components/SettingsPanel';

export default function Home() {
  const [activeTab, setActiveTab] = useState('upload');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleImportSuccess = () => {
    // 刷新数据
    setRefreshKey(k => k + 1);
  };

  const renderPanel = () => {
    switch (activeTab) {
      case 'upload':
        return <UploadPanel onImportSuccess={handleImportSuccess} />;
      case 'filter':
        return <FilterPanel key={refreshKey} />;
      case 'scoring':
        return <ScoringPanel key={refreshKey} />;
      case 'export':
        return <ExportPanel />;
      case 'statistics':
        return <StatisticsPanel key={refreshKey} />;
      case 'settings':
        return <SettingsPanel />;
      default:
        return <UploadPanel onImportSuccess={handleImportSuccess} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="flex-1 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto">
          {renderPanel()}
        </div>
      </main>
    </div>
  );
}
