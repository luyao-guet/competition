'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, AlertTriangle, CheckCircle, XCircle, Loader2, RefreshCw } from 'lucide-react';
import { getExhibits, getFilterOptions, checkNegativeNews } from '@/lib/api';
import { statusLabels, statusColors, truncateText } from '@/lib/utils';
import type { Exhibit, FilterOptions, PaginatedResponse } from '@/types';

export default function FilterPanel() {
  const [exhibits, setExhibits] = useState<Exhibit[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState<Set<number>>(new Set());
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // 筛选条件
  const [filters, setFilters] = useState({
    category: '',
    country: '',
    keyword: '',
    status: '',
    has_negative_news: undefined as boolean | undefined,
  });

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadFilterOptions();
  }, []);

  useEffect(() => {
    loadExhibits();
  }, [page, filters]);

  const loadFilterOptions = async () => {
    try {
      const result = await getFilterOptions();
      if (result.success && result.data) {
        setFilterOptions(result.data);
      }
    } catch (error) {
      console.error('加载筛选选项失败:', error);
    }
  };

  const loadExhibits = async () => {
    setLoading(true);
    try {
      const result: PaginatedResponse<Exhibit> = await getExhibits({
        page,
        page_size: 15,
        ...filters,
      });
      setExhibits(result.data);
      setTotal(result.total);
      setTotalPages(result.total_pages);
    } catch (error) {
      console.error('加载展品失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckNews = async (ids: number[]) => {
    setChecking(new Set(ids));
    try {
      await checkNegativeNews(ids);
      loadExhibits();
    } catch (error) {
      console.error('检测失败:', error);
    } finally {
      setChecking(new Set());
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === exhibits.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(exhibits.map(e => e.id)));
    }
  };

  const toggleSelect = (id: number) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const renderNewsStatus = (exhibit: Exhibit) => {
    if (checking.has(exhibit.id)) {
      return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
    }
    if (exhibit.has_negative_news === null) {
      return <span className="text-gray-400">未检测</span>;
    }
    if (exhibit.has_negative_news) {
      return (
        <span className="flex items-center gap-1 text-red-600" title={exhibit.negative_news_detail || ''}>
          <AlertTriangle className="w-4 h-4" />
          有风险
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-green-600">
        <CheckCircle className="w-4 h-4" />
        正常
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">客观筛选</h2>
          <p className="text-gray-500 mt-1">按条件筛选展品，检测负面新闻</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">共 {total} 条数据</span>
          <button onClick={loadExhibits} className="btn btn-outline flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            刷新
          </button>
        </div>
      </div>

      {/* 筛选条件 */}
      <div className="card p-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="搜索展品/展商..."
              value={filters.keyword}
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
              className="input pl-10"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="select"
          >
            <option value="">全部类别</option>
            {filterOptions?.categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={filters.country}
            onChange={(e) => setFilters({ ...filters, country: e.target.value })}
            className="select"
          >
            <option value="">全部国别</option>
            {filterOptions?.countries.map((country) => (
              <option key={country} value={country}>{country}</option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="select"
          >
            <option value="">全部状态</option>
            {filterOptions?.statuses.map((status) => (
              <option key={status} value={status}>{statusLabels[status]}</option>
            ))}
          </select>

          <select
            value={filters.has_negative_news === undefined ? '' : String(filters.has_negative_news)}
            onChange={(e) => setFilters({
              ...filters,
              has_negative_news: e.target.value === '' ? undefined : e.target.value === 'true'
            })}
            className="select"
          >
            <option value="">负面新闻</option>
            <option value="false">无负面</option>
            <option value="true">有负面</option>
          </select>
        </div>

        {/* 批量操作 */}
        {selectedIds.size > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-4">
            <span className="text-sm text-gray-600">已选择 {selectedIds.size} 项</span>
            <button
              onClick={() => handleCheckNews(Array.from(selectedIds))}
              disabled={checking.size > 0}
              className="btn btn-primary flex items-center gap-2"
            >
              {checking.size > 0 ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Filter className="w-4 h-4" />
              )}
              批量检测负面新闻
            </button>
          </div>
        )}
      </div>

      {/* 展品列表 */}
      <div className="card">
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-500" />
            <p className="mt-2 text-gray-500">加载中...</p>
          </div>
        ) : exhibits.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            暂无数据，请先导入展品
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th className="w-12">
                      <input
                        type="checkbox"
                        checked={selectedIds.size === exhibits.length}
                        onChange={handleSelectAll}
                        className="w-4 h-4 rounded border-gray-300"
                      />
                    </th>
                    <th>展品名称</th>
                    <th>展商</th>
                    <th>国别</th>
                    <th>类别</th>
                    <th>负面新闻</th>
                    <th>状态</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {exhibits.map((exhibit) => (
                    <tr key={exhibit.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(exhibit.id)}
                          onChange={() => toggleSelect(exhibit.id)}
                          className="w-4 h-4 rounded border-gray-300"
                        />
                      </td>
                      <td>
                        <div className="font-medium text-gray-900">{exhibit.name}</div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {truncateText(exhibit.description, 40)}
                        </div>
                      </td>
                      <td>{exhibit.exhibitor}</td>
                      <td>{exhibit.country || '-'}</td>
                      <td>{exhibit.category || '-'}</td>
                      <td>{renderNewsStatus(exhibit)}</td>
                      <td>
                        <span className={`badge ${statusColors[exhibit.status]}`}>
                          {statusLabels[exhibit.status]}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => handleCheckNews([exhibit.id])}
                          disabled={checking.has(exhibit.id)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          检测
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 分页 */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-gray-100 flex items-center justify-between">
                <div className="text-sm text-gray-500">
                  第 {page} 页，共 {totalPages} 页
                </div>
                <div className="pagination">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="pagination-btn"
                  >
                    上一页
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = page <= 3 ? i + 1 : page + i - 2;
                    if (pageNum > totalPages) return null;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="pagination-btn"
                  >
                    下一页
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

