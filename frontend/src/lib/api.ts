import type {
  Exhibit,
  ExhibitCreate,
  ExcelParseResult,
  FilterOptions,
  PaginatedResponse,
  ScoringConfig,
  Statistics,
  ApiResponse,
} from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// 通用请求函数
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: '请求失败' }));
    throw new Error(error.detail || error.message || '请求失败');
  }

  return response.json();
}

// ============ 展品相关API ============

// 上传Excel文件
export async function uploadExcel(file: File): Promise<{ success: boolean; message: string; data: ExcelParseResult }> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/api/exhibits/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: '上传失败' }));
    throw new Error(error.detail || '上传失败');
  }

  return response.json();
}

// 批量导入展品
export async function importExhibits(exhibits: ExhibitCreate[]): Promise<ApiResponse<{ imported: number }>> {
  return request('/api/exhibits/import', {
    method: 'POST',
    body: JSON.stringify({ exhibits }),
  });
}

// 获取展品列表
export async function getExhibits(params: {
  page?: number;
  page_size?: number;
  category?: string;
  country?: string;
  keyword?: string;
  status?: string;
  has_negative_news?: boolean;
  scored_only?: boolean;
} = {}): Promise<PaginatedResponse<Exhibit>> {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });

  return request(`/api/exhibits?${searchParams.toString()}`);
}

// 获取筛选选项
export async function getFilterOptions(): Promise<ApiResponse<FilterOptions>> {
  return request('/api/exhibits/filters');
}

// 获取单个展品
export async function getExhibit(id: number): Promise<ApiResponse<Exhibit>> {
  return request(`/api/exhibits/${id}`);
}

// 更新展品
export async function updateExhibit(id: number, data: Partial<Exhibit>): Promise<ApiResponse<Exhibit>> {
  return request(`/api/exhibits/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// 删除展品
export async function deleteExhibit(id: number): Promise<ApiResponse> {
  return request(`/api/exhibits/${id}`, {
    method: 'DELETE',
  });
}

// 清空所有展品
export async function clearAllExhibits(): Promise<ApiResponse> {
  return request('/api/exhibits', {
    method: 'DELETE',
  });
}

// 批量检测负面新闻
export async function checkNegativeNews(exhibitIds: number[]): Promise<ApiResponse<{ results: unknown[] }>> {
  return request('/api/exhibits/check-news', {
    method: 'POST',
    body: JSON.stringify(exhibitIds),
  });
}

// ============ 评分相关API ============

// 获取评分配置
export async function getScoringConfigs(): Promise<ApiResponse<ScoringConfig[]>> {
  return request('/api/scoring/config');
}

// 获取当前激活的评分配置
export async function getActiveConfig(): Promise<ApiResponse<ScoringConfig>> {
  return request('/api/scoring/config/active');
}

// 创建评分配置
export async function createScoringConfig(config: Omit<ScoringConfig, 'id' | 'created_at' | 'updated_at' | 'is_active'>): Promise<ApiResponse<ScoringConfig>> {
  return request('/api/scoring/config', {
    method: 'POST',
    body: JSON.stringify(config),
  });
}

// 更新评分配置
export async function updateScoringConfig(id: number, config: Partial<ScoringConfig>): Promise<ApiResponse<ScoringConfig>> {
  return request(`/api/scoring/config/${id}`, {
    method: 'PUT',
    body: JSON.stringify(config),
  });
}

// AI评分
export async function aiScoreExhibits(params: {
  exhibit_ids: number[];
  config_id?: number;
  use_vision?: boolean;
  custom_prompt?: string;
}): Promise<ApiResponse<{ results: unknown[] }>> {
  return request('/api/scoring/ai-score', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

// 确认评分
export async function confirmScore(exhibitId: number, scores: Record<string, unknown>, notes?: string): Promise<ApiResponse<Exhibit>> {
  return request(`/api/scoring/${exhibitId}/confirm`, {
    method: 'POST',
    body: JSON.stringify({ scores, notes }),
  });
}

// 淘汰展品
export async function rejectExhibit(exhibitId: number, reason?: string): Promise<ApiResponse> {
  return request(`/api/scoring/${exhibitId}/reject?${reason ? `reason=${encodeURIComponent(reason)}` : ''}`, {
    method: 'POST',
  });
}

// ============ 导出相关API ============

// 导出Excel
export function getExcelExportUrl(params: {
  status?: string;
  category?: string;
  country?: string;
  scored_only?: boolean;
  include_scores?: boolean;
} = {}): string {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });
  return `${API_BASE}/api/export/excel?${searchParams.toString()}`;
}

// 导出PDF
export function getPdfExportUrl(params: {
  status?: string;
  category?: string;
  report_type?: 'detail' | 'summary';
} = {}): string {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });
  return `${API_BASE}/api/export/pdf?${searchParams.toString()}`;
}

// 获取统计数据
export async function getStatistics(): Promise<ApiResponse<Statistics>> {
  return request('/api/export/statistics');
}

