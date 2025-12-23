'use client';

import { useState, useEffect } from 'react';
import { BarChart3, PieChart, TrendingUp, AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import { getStatistics } from '@/lib/api';
import type { Statistics } from '@/types';

export default function StatisticsPanel() {
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    setLoading(true);
    try {
      const result = await getStatistics();
      if (result.data) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center text-gray-500 py-12">
        暂无数据
      </div>
    );
  }

  const statusLabels: Record<string, string> = {
    pending: '待评选',
    filtered: '已筛选',
    ai_scored: 'AI已评',
    confirmed: '已确认',
    rejected: '已淘汰',
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-gray-500',
    filtered: 'bg-blue-500',
    ai_scored: 'bg-purple-500',
    confirmed: 'bg-green-500',
    rejected: 'bg-red-500',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">数据统计</h2>
          <p className="text-gray-500 mt-1">展品评选进度和分布统计</p>
        </div>
        <button onClick={loadStatistics} className="btn btn-outline flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          刷新
        </button>
      </div>

      {/* 概览卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
              <div className="text-sm text-gray-500">展品总数</div>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.by_status.ai_scored}</div>
              <div className="text-sm text-gray-500">AI已评分</div>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <PieChart className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.by_status.confirmed}</div>
              <div className="text-sm text-gray-500">已确认评分</div>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{stats.negative_news.has_negative}</div>
              <div className="text-sm text-gray-500">有负面新闻</div>
            </div>
          </div>
        </div>
      </div>

      {/* 状态分布 */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">评选状态分布</h3>
        <div className="space-y-3">
          {Object.entries(stats.by_status).map(([status, count]) => {
            const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
            return (
              <div key={status}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-600">{statusLabels[status]}</span>
                  <span className="text-sm font-medium text-gray-900">
                    {count} ({percentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className={`progress-bar-fill ${statusColors[status]}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 类别分布 */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">类别分布</h3>
          {Object.keys(stats.by_category).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(stats.by_category)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([category, count]) => {
                  const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                  return (
                    <div key={category} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 truncate flex-1">{category}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900 w-8 text-right">
                          {count}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="text-gray-500 text-center py-4">暂无数据</div>
          )}
        </div>

        {/* 国别分布 */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">国别分布</h3>
          {Object.keys(stats.by_country).length > 0 ? (
            <div className="space-y-3">
              {Object.entries(stats.by_country)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([country, count]) => {
                  const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                  return (
                    <div key={country} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 truncate flex-1">{country}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-green-500"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900 w-8 text-right">
                          {count}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          ) : (
            <div className="text-gray-500 text-center py-4">暂无数据</div>
          )}
        </div>
      </div>

      {/* 负面新闻统计 */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">负面新闻检测</h3>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="p-4 bg-gray-50 rounded-xl">
            <div className="text-2xl font-bold text-gray-900">{stats.negative_news.total_checked}</div>
            <div className="text-sm text-gray-500">已检测</div>
          </div>
          <div className="p-4 bg-green-50 rounded-xl">
            <div className="text-2xl font-bold text-green-600">
              {stats.negative_news.total_checked - stats.negative_news.has_negative}
            </div>
            <div className="text-sm text-gray-500">无负面</div>
          </div>
          <div className="p-4 bg-red-50 rounded-xl">
            <div className="text-2xl font-bold text-red-600">{stats.negative_news.has_negative}</div>
            <div className="text-sm text-gray-500">有负面</div>
          </div>
        </div>
      </div>
    </div>
  );
}

