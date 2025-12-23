import { clsx, type ClassValue } from 'clsx';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

// 状态标签映射
export const statusLabels: Record<string, string> = {
  pending: '待评选',
  filtered: '已筛选',
  ai_scored: 'AI已评',
  confirmed: '已确认',
  rejected: '已淘汰',
};

// 状态颜色映射
export const statusColors: Record<string, string> = {
  pending: 'bg-gray-100 text-gray-800',
  filtered: 'bg-blue-100 text-blue-800',
  ai_scored: 'bg-purple-100 text-purple-800',
  confirmed: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};

// 格式化日期
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// 截断文本
export function truncateText(text: string, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

