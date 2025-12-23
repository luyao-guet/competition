'use client';

import { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { getFilterOptions, getExcelExportUrl, getPdfExportUrl } from '@/lib/api';
import type { FilterOptions } from '@/types';

export default function ExportPanel() {
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [loading, setLoading] = useState(true);

  // 导出选项
  const [exportFilters, setExportFilters] = useState({
    status: '',
    category: '',
    scored_only: false,
    include_scores: true,
    report_type: 'detail' as 'detail' | 'summary',
  });

  useEffect(() => {
    loadFilterOptions();
  }, []);

  const loadFilterOptions = async () => {
    try {
      const result = await getFilterOptions();
      if (result.data) {
        setFilterOptions(result.data);
      }
    } catch (error) {
      console.error('加载筛选选项失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExcelExport = () => {
    const url = getExcelExportUrl({
      status: exportFilters.status || undefined,
      category: exportFilters.category || undefined,
      scored_only: exportFilters.scored_only || undefined,
      include_scores: exportFilters.include_scores,
    });
    window.open(url, '_blank');
  };

  const handlePdfExport = () => {
    const url = getPdfExportUrl({
      status: exportFilters.status || undefined,
      category: exportFilters.category || undefined,
      report_type: exportFilters.report_type,
    });
    window.open(url, '_blank');
  };

  const statusLabels: Record<string, string> = {
    pending: '待评选',
    filtered: '已筛选',
    ai_scored: 'AI已评',
    confirmed: '已确认',
    rejected: '已淘汰',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">结果导出</h2>
        <p className="text-gray-500 mt-1">导出评选结果为Excel或PDF格式</p>
      </div>

      {/* 导出筛选条件 */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">导出选项</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              筛选状态
            </label>
            <select
              value={exportFilters.status}
              onChange={(e) => setExportFilters({ ...exportFilters, status: e.target.value })}
              className="select"
            >
              <option value="">全部状态</option>
              {filterOptions?.statuses.map((status) => (
                <option key={status} value={status}>{statusLabels[status]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              筛选类别
            </label>
            <select
              value={exportFilters.category}
              onChange={(e) => setExportFilters({ ...exportFilters, category: e.target.value })}
              className="select"
            >
              <option value="">全部类别</option>
              {filterOptions?.categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              PDF报告类型
            </label>
            <select
              value={exportFilters.report_type}
              onChange={(e) => setExportFilters({ 
                ...exportFilters, 
                report_type: e.target.value as 'detail' | 'summary' 
              })}
              className="select"
            >
              <option value="detail">详细报告</option>
              <option value="summary">汇总表格</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={exportFilters.scored_only}
              onChange={(e) => setExportFilters({ ...exportFilters, scored_only: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300"
            />
            <span className="text-sm text-gray-700">仅导出已评分展品</span>
          </label>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={exportFilters.include_scores}
              onChange={(e) => setExportFilters({ ...exportFilters, include_scores: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300"
            />
            <span className="text-sm text-gray-700">包含评分数据</span>
          </label>
        </div>
      </div>

      {/* 导出按钮 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <FileSpreadsheet className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">导出为Excel</h3>
              <p className="text-sm text-gray-500">完整数据表格，便于数据分析</p>
            </div>
          </div>
          <button
            onClick={handleExcelExport}
            className="btn btn-success w-full flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            导出Excel
          </button>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">导出为PDF</h3>
              <p className="text-sm text-gray-500">格式化报告，便于打印分享</p>
            </div>
          </div>
          <button
            onClick={handlePdfExport}
            className="btn btn-danger w-full flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            导出PDF
          </button>
        </div>
      </div>

      {/* 导出说明 */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">导出说明</h3>
        <div className="space-y-3 text-sm text-gray-600">
          <p>
            <strong>Excel格式：</strong>
            包含展品基本信息、负面新闻检测结果、AI评分详情、最终评分及人工备注。
          </p>
          <p>
            <strong>PDF详细报告：</strong>
            每个展品单独展示，包含完整评分信息和评分理由。
          </p>
          <p>
            <strong>PDF汇总表格：</strong>
            表格形式展示所有展品的核心评分数据，便于快速浏览对比。
          </p>
        </div>
      </div>
    </div>
  );
}

