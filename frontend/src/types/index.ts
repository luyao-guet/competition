// 展品状态枚举
export type ExhibitStatus = 'pending' | 'filtered' | 'ai_scored' | 'confirmed' | 'rejected';

// 展品数据类型
export interface Exhibit {
  id: number;
  name: string;
  exhibitor: string;
  country: string;
  category: string;
  description: string;
  image_url: string;
  has_negative_news: boolean | null;
  negative_news_detail: string | null;
  news_checked_at: string | null;
  ai_scores: AIScoreResult | null;
  ai_reasoning: string | null;
  ai_scored_at: string | null;
  final_scores: ScoreResult | null;
  manual_notes: string | null;
  confirmed_at: string | null;
  status: ExhibitStatus;
  created_at: string;
  updated_at: string;
}

// AI评分结果
export interface AIScoreResult {
  scores: Record<string, number>;
  weighted_score: number;
  reasoning: string;
  highlights?: string[];
  concerns?: string[];
  visual_analysis?: string;
  error?: boolean;
  message?: string;
}

// 评分结果
export interface ScoreResult {
  scores: Record<string, number>;
  weighted_score: number;
}

// 评分维度配置
export interface ScoringDimension {
  name: string;
  weight: number;
  description: string;
}

// 评分配置
export interface ScoringConfig {
  id: number;
  name: string;
  dimensions: ScoringDimension[];
  prompt_template: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Excel解析结果
export interface ExcelParseResult {
  success: boolean;
  total: number;
  exhibits: ExhibitCreate[];
  errors: { row: number; error: string }[];
  headers: string[];
  column_mapping: Record<string, number>;
}

// 创建展品请求
export interface ExhibitCreate {
  name: string;
  exhibitor: string;
  country: string;
  category: string;
  description: string;
  image_url: string;
  row_number?: number;
}

// 筛选选项
export interface FilterOptions {
  categories: string[];
  countries: string[];
  statuses: string[];
}

// 分页响应
export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

// 统计数据
export interface Statistics {
  total: number;
  by_status: {
    pending: number;
    filtered: number;
    ai_scored: number;
    confirmed: number;
    rejected: number;
  };
  negative_news: {
    total_checked: number;
    has_negative: number;
  };
  by_category: Record<string, number>;
  by_country: Record<string, number>;
}

// 负面新闻检测结果
export interface NegativeNewsResult {
  has_negative_news: boolean;
  news_summary: string;
  news_sources: string[];
  risk_level: 'high' | 'medium' | 'low' | 'none' | 'unknown';
  details: string;
}

// API响应类型
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

