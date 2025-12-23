'use client';

import { useState, useEffect } from 'react';
import { Settings, Plus, Trash2, Save, Loader2 } from 'lucide-react';
import { getScoringConfigs, createScoringConfig, updateScoringConfig } from '@/lib/api';
import type { ScoringConfig, ScoringDimension } from '@/types';

export default function SettingsPanel() {
  const [configs, setConfigs] = useState<ScoringConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingConfig, setEditingConfig] = useState<Partial<ScoringConfig> | null>(null);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const result = await getScoringConfigs();
      if (result.data) {
        setConfigs(result.data);
      }
    } catch (error) {
      console.error('加载配置失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const startNewConfig = () => {
    setEditingConfig({
      name: '新配置',
      dimensions: [
        { name: '创新性', weight: 0.25, description: '展品的创新程度' },
        { name: '实用性', weight: 0.25, description: '展品的实用价值' },
        { name: '市场潜力', weight: 0.25, description: '商业化前景' },
        { name: '外观设计', weight: 0.25, description: '外观美观度' },
      ],
      prompt_template: '',
    });
    setIsNew(true);
  };

  const startEditConfig = (config: ScoringConfig) => {
    setEditingConfig({ ...config });
    setIsNew(false);
  };

  const updateDimension = (index: number, field: keyof ScoringDimension, value: string | number) => {
    if (!editingConfig?.dimensions) return;
    
    const newDimensions = [...editingConfig.dimensions];
    newDimensions[index] = {
      ...newDimensions[index],
      [field]: field === 'weight' ? parseFloat(value as string) || 0 : value
    };
    setEditingConfig({ ...editingConfig, dimensions: newDimensions });
  };

  const addDimension = () => {
    if (!editingConfig?.dimensions) return;
    
    setEditingConfig({
      ...editingConfig,
      dimensions: [
        ...editingConfig.dimensions,
        { name: '新维度', weight: 0, description: '' }
      ]
    });
  };

  const removeDimension = (index: number) => {
    if (!editingConfig?.dimensions) return;
    
    const newDimensions = editingConfig.dimensions.filter((_, i) => i !== index);
    setEditingConfig({ ...editingConfig, dimensions: newDimensions });
  };

  const saveConfig = async () => {
    if (!editingConfig || !editingConfig.name || !editingConfig.dimensions) return;

    // 验证权重
    const totalWeight = editingConfig.dimensions.reduce((sum, d) => sum + d.weight, 0);
    if (Math.abs(totalWeight - 1) > 0.01) {
      alert(`评分维度权重总和必须为1，当前为 ${totalWeight.toFixed(2)}`);
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        await createScoringConfig({
          name: editingConfig.name,
          dimensions: editingConfig.dimensions,
          prompt_template: editingConfig.prompt_template || null
        });
      } else if (editingConfig.id) {
        await updateScoringConfig(editingConfig.id, {
          name: editingConfig.name,
          dimensions: editingConfig.dimensions,
          prompt_template: editingConfig.prompt_template
        });
      }
      setEditingConfig(null);
      loadConfigs();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const setActiveConfig = async (configId: number) => {
    try {
      await updateScoringConfig(configId, { is_active: true });
      loadConfigs();
    } catch (error) {
      console.error('设置激活配置失败:', error);
    }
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">评分配置</h2>
          <p className="text-gray-500 mt-1">管理AI评分维度和提示词模板</p>
        </div>
        <button onClick={startNewConfig} className="btn btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          新建配置
        </button>
      </div>

      {/* 配置列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {configs.map((config) => (
          <div
            key={config.id}
            className={`card p-4 cursor-pointer transition-all ${
              config.is_active ? 'ring-2 ring-blue-500' : 'hover:shadow-md'
            }`}
            onClick={() => startEditConfig(config)}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900">{config.name}</h3>
              {config.is_active ? (
                <span className="badge bg-blue-100 text-blue-800">当前使用</span>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveConfig(config.id);
                  }}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  设为默认
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {config.dimensions.map((dim) => (
                <span key={dim.name} className="badge bg-gray-100 text-gray-700">
                  {dim.name} ({(dim.weight * 100).toFixed(0)}%)
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* 编辑配置 */}
      {editingConfig && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold text-gray-900 text-lg">
              {isNew ? '新建评分配置' : '编辑评分配置'}
            </h3>
            <button
              onClick={() => setEditingConfig(null)}
              className="text-gray-500 hover:text-gray-700"
            >
              取消
            </button>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                配置名称
              </label>
              <input
                type="text"
                value={editingConfig.name || ''}
                onChange={(e) => setEditingConfig({ ...editingConfig, name: e.target.value })}
                className="input"
                placeholder="输入配置名称"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  评分维度
                </label>
                <span className="text-sm text-gray-500">
                  权重总和: {editingConfig.dimensions?.reduce((sum, d) => sum + d.weight, 0).toFixed(2)}
                </span>
              </div>
              
              <div className="space-y-3">
                {editingConfig.dimensions?.map((dim, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <input
                      type="text"
                      value={dim.name}
                      onChange={(e) => updateDimension(index, 'name', e.target.value)}
                      className="input flex-1"
                      placeholder="维度名称"
                    />
                    <input
                      type="number"
                      value={dim.weight}
                      onChange={(e) => updateDimension(index, 'weight', e.target.value)}
                      className="input w-24"
                      placeholder="权重"
                      step="0.05"
                      min="0"
                      max="1"
                    />
                    <input
                      type="text"
                      value={dim.description}
                      onChange={(e) => updateDimension(index, 'description', e.target.value)}
                      className="input flex-1"
                      placeholder="描述"
                    />
                    <button
                      onClick={() => removeDimension(index)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              
              <button
                onClick={addDimension}
                className="mt-3 text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                添加维度
              </button>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                提示词模板（可选）
              </label>
              <textarea
                value={editingConfig.prompt_template || ''}
                onChange={(e) => setEditingConfig({ ...editingConfig, prompt_template: e.target.value })}
                className="input min-h-32"
                placeholder="添加自定义评分提示词，将会附加到默认提示词之前..."
              />
            </div>

            <button
              onClick={saveConfig}
              disabled={saving}
              className="btn btn-primary flex items-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              保存配置
            </button>
          </div>
        </div>
      )}

      {/* 使用说明 */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          配置说明
        </h3>
        <div className="space-y-3 text-sm text-gray-600">
          <p>
            <strong>评分维度：</strong>
            定义AI评分的考量维度，每个维度包含名称、权重（0-1）和描述。所有维度权重之和必须等于1。
          </p>
          <p>
            <strong>提示词模板：</strong>
            可选的自定义提示词，用于给AI提供额外的评分指导。例如特定行业的评分标准、关注要点等。
          </p>
          <p>
            <strong>默认配置：</strong>
            标记为"当前使用"的配置将作为AI评分的默认配置。可随时切换不同配置。
          </p>
        </div>
      </div>
    </div>
  );
}

