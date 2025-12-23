'use client';

import { Upload, Filter, Sparkles, Download, BarChart3, Settings } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const navItems = [
  { id: 'upload', label: '数据导入', icon: Upload },
  { id: 'filter', label: '客观筛选', icon: Filter },
  { id: 'scoring', label: 'AI评分', icon: Sparkles },
  { id: 'export', label: '结果导出', icon: Download },
  { id: 'statistics', label: '数据统计', icon: BarChart3 },
  { id: 'settings', label: '评分配置', icon: Settings },
];

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <aside className="w-64 bg-white border-r border-gray-100 h-screen sticky top-0">
      <div className="p-6">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <span className="text-2xl">🏆</span>
          展品评选系统
        </h1>
        <p className="text-sm text-gray-500 mt-1">博览会展品管理平台</p>
      </div>
      
      <nav className="px-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`nav-item w-full ${isActive ? 'active' : ''}`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-100">
        <div className="text-xs text-gray-400 text-center">
          Powered by DeepSeek AI
        </div>
      </div>
    </aside>
  );
}

