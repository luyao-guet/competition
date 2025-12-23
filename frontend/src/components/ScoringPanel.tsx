'use client';

import { useState, useEffect } from 'react';
import { Sparkles, Eye, Check, X, Loader2, ChevronDown, ChevronUp, Image as ImageIcon } from 'lucide-react';
import { getExhibits, getActiveConfig, aiScoreExhibits, confirmScore, rejectExhibit } from '@/lib/api';
import { statusLabels, statusColors, truncateText } from '@/lib/utils';
import type { Exhibit, ScoringConfig, AIScoreResult } from '@/types';

export default function ScoringPanel() {
  const [exhibits, setExhibits] = useState<Exhibit[]>([]);
  const [config, setConfig] = useState<ScoringConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [scoring, setScoring] = useState<Set<number>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [useVision, setUseVision] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadData();
  }, [page]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [exhibitsRes, configRes] = await Promise.all([
        getExhibits({ page, page_size: 10, status: '' }),
        getActiveConfig()
      ]);
      setExhibits(exhibitsRes.data);
      setTotal(exhibitsRes.total);
      if (configRes.data) {
        setConfig(configRes.data);
      }
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAIScore = async (ids: number[]) => {
    setScoring(new Set(ids));
    try {
      await aiScoreExhibits({
        exhibit_ids: ids,
        config_id: config?.id,
        use_vision: useVision,
        custom_prompt: customPrompt || undefined
      });
      loadData();
    } catch (error) {
      console.error('AI评分失败:', error);
    } finally {
      setScoring(new Set());
    }
  };

  const handleConfirm = async (exhibit: Exhibit) => {
    if (!exhibit.ai_scores) return;
    
    try {
      await confirmScore(exhibit.id, exhibit.ai_scores);
      loadData();
    } catch (error) {
      console.error('确认评分失败:', error);
    }
  };

  const handleReject = async (exhibit: Exhibit) => {
    const reason = prompt('请输入淘汰原因（可选）：');
    try {
      await rejectExhibit(exhibit.id, reason || undefined);
      loadData();
    } catch (error) {
      console.error('淘汰失败:', error);
    }
  };

  const renderScoreDetails = (scores: AIScoreResult) => {
    if (scores.error) {
      return <div className="text-red-500">{scores.message}</div>;
    }

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(scores.scores || {}).map(([dim, score]) => (
            <div key={dim} className="bg-gray-50 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold text-blue-600">{score}</div>
              <div className="text-sm text-gray-600">{dim}</div>
            </div>
          ))}
        </div>
        
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="text-lg font-semibold text-blue-800">
            加权总分: {scores.weighted_score?.toFixed(1)} 分
          </div>
        </div>

        {scores.reasoning && (
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="font-medium text-gray-700 mb-2">评分理由</h4>
            <p className="text-gray-600">{scores.reasoning}</p>
          </div>
        )}

        {scores.visual_analysis && (
          <div className="bg-purple-50 rounded-lg p-4">
            <h4 className="font-medium text-purple-700 mb-2">视觉分析</h4>
            <p className="text-purple-600">{scores.visual_analysis}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          {scores.highlights && scores.highlights.length > 0 && (
            <div className="bg-green-50 rounded-lg p-4">
              <h4 className="font-medium text-green-700 mb-2">亮点</h4>
              <ul className="list-disc list-inside text-green-600 text-sm space-y-1">
                {scores.highlights.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            </div>
          )}
          
          {scores.concerns && scores.concerns.length > 0 && (
            <div className="bg-yellow-50 rounded-lg p-4">
              <h4 className="font-medium text-yellow-700 mb-2">待改进</h4>
              <ul className="list-disc list-inside text-yellow-600 text-sm space-y-1">
                {scores.concerns.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">AI智能评分</h2>
          <p className="text-gray-500 mt-1">使用DeepSeek大模型进行多维度评分</p>
        </div>
      </div>

      {/* 评分设置 */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">评分设置</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              当前评分维度
            </label>
            <div className="flex flex-wrap gap-2">
              {config?.dimensions.map((dim) => (
                <span key={dim.name} className="badge bg-blue-100 text-blue-800">
                  {dim.name} ({(dim.weight * 100).toFixed(0)}%)
                </span>
              ))}
            </div>
          </div>
          
          <div>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={useVision}
                onChange={(e) => setUseVision(e.target.checked)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm font-medium text-gray-700">
                使用视觉模型（VLM）分析展品图片
              </span>
            </label>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            自定义提示词（可选）
          </label>
          <textarea
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="添加额外的评分要求或关注点..."
            className="input min-h-20"
          />
        </div>

        {/* 批量评分 */}
        {selectedIds.size > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-4">
            <span className="text-sm text-gray-600">已选择 {selectedIds.size} 项</span>
            <button
              onClick={() => handleAIScore(Array.from(selectedIds))}
              disabled={scoring.size > 0}
              className="btn btn-primary flex items-center gap-2"
            >
              {scoring.size > 0 ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              批量AI评分
            </button>
          </div>
        )}
      </div>

      {/* 展品列表 */}
      <div className="space-y-4">
        {loading ? (
          <div className="card p-12 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-500" />
            <p className="mt-2 text-gray-500">加载中...</p>
          </div>
        ) : exhibits.length === 0 ? (
          <div className="card p-12 text-center text-gray-500">
            暂无数据
          </div>
        ) : (
          exhibits.map((exhibit) => (
            <div key={exhibit.id} className="card">
              <div className="p-4 flex items-center gap-4">
                <input
                  type="checkbox"
                  checked={selectedIds.has(exhibit.id)}
                  onChange={() => {
                    const newSet = new Set(selectedIds);
                    if (newSet.has(exhibit.id)) {
                      newSet.delete(exhibit.id);
                    } else {
                      newSet.add(exhibit.id);
                    }
                    setSelectedIds(newSet);
                  }}
                  className="w-4 h-4 rounded border-gray-300"
                />

                {exhibit.image_url ? (
                  <img
                    src={exhibit.image_url}
                    alt={exhibit.name}
                    className="w-16 h-16 object-cover rounded-lg"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23e5e7eb" width="100" height="100"/><text x="50" y="50" text-anchor="middle" dy=".3em" fill="%239ca3af" font-size="14">无图</text></svg>';
                    }}
                  />
                ) : (
                  <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-gray-400" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{exhibit.name}</h3>
                    <span className={`badge ${statusColors[exhibit.status]}`}>
                      {statusLabels[exhibit.status]}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {exhibit.exhibitor} · {exhibit.country} · {exhibit.category}
                  </p>
                  <p className="text-sm text-gray-600 mt-1">
                    {truncateText(exhibit.description, 80)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {exhibit.ai_scores && !exhibit.ai_scores.error && (
                    <div className="text-center px-4">
                      <div className="text-2xl font-bold text-blue-600">
                        {exhibit.ai_scores.weighted_score?.toFixed(1)}
                      </div>
                      <div className="text-xs text-gray-500">AI总分</div>
                    </div>
                  )}

                  {scoring.has(exhibit.id) ? (
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                  ) : (
                    <>
                      <button
                        onClick={() => handleAIScore([exhibit.id])}
                        className="btn btn-primary flex items-center gap-1"
                        title="AI评分"
                      >
                        <Sparkles className="w-4 h-4" />
                        评分
                      </button>
                      
                      {exhibit.ai_scores && (
                        <>
                          <button
                            onClick={() => handleConfirm(exhibit)}
                            className="btn btn-success flex items-center gap-1"
                            title="确认评分"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleReject(exhibit)}
                            className="btn btn-danger flex items-center gap-1"
                            title="淘汰"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setExpandedId(expandedId === exhibit.id ? null : exhibit.id)}
                        className="btn btn-outline"
                      >
                        {expandedId === exhibit.id ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 展开详情 */}
              {expandedId === exhibit.id && (
                <div className="border-t border-gray-100 p-6 bg-gray-50">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-medium text-gray-700 mb-2">展品介绍</h4>
                      <p className="text-gray-600">{exhibit.description || '暂无介绍'}</p>
                    </div>
                    
                    {exhibit.ai_scores && (
                      <div>
                        <h4 className="font-medium text-gray-700 mb-2">AI评分详情</h4>
                        {renderScoreDetails(exhibit.ai_scores)}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* 分页 */}
      {total > 10 && (
        <div className="flex justify-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="pagination-btn"
          >
            上一页
          </button>
          <span className="px-4 py-2 text-gray-600">
            第 {page} 页 / 共 {Math.ceil(total / 10)} 页
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={page >= Math.ceil(total / 10)}
            className="pagination-btn"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  );
}

