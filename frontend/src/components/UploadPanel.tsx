'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileSpreadsheet, Check, AlertCircle, Trash2, Loader2 } from 'lucide-react';
import { uploadExcel, importExhibits, clearAllExhibits } from '@/lib/api';
import type { ExhibitCreate, ExcelParseResult } from '@/types';

interface UploadPanelProps {
  onImportSuccess: () => void;
}

export default function UploadPanel({ onImportSuccess }: UploadPanelProps) {
  const [parseResult, setParseResult] = useState<ExcelParseResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setParseResult(null);

    try {
      const result = await uploadExcel(file);
      setParseResult(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setUploading(false);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
    },
    multiple: false,
  });

  const handleImport = async () => {
    if (!parseResult?.exhibits?.length) return;

    setImporting(true);
    setError(null);

    try {
      await importExhibits(parseResult.exhibits as ExhibitCreate[]);
      setParseResult(null);
      onImportSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入失败');
    } finally {
      setImporting(false);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('确定要清空所有展品数据吗？此操作不可恢复！')) return;

    setClearing(true);
    try {
      await clearAllExhibits();
      onImportSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : '清空失败');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">数据导入</h2>
          <p className="text-gray-500 mt-1">上传Excel文件导入展品数据</p>
        </div>
        <button
          onClick={handleClearAll}
          disabled={clearing}
          className="btn btn-danger flex items-center gap-2"
        >
          {clearing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          清空数据
        </button>
      </div>

      {/* 上传区域 */}
      <div
        {...getRootProps()}
        className={`upload-zone ${isDragActive ? 'active' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          {uploading ? (
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          ) : (
            <Upload className="w-12 h-12 text-gray-400" />
          )}
          <div>
            <p className="text-lg font-medium text-gray-700">
              {isDragActive ? '释放文件以上传' : '拖拽Excel文件到这里，或点击选择'}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              支持 .xlsx, .xls 格式
            </p>
          </div>
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 解析结果预览 */}
      {parseResult && (
        <div className="card">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-8 h-8 text-green-500" />
                <div>
                  <h3 className="font-semibold text-gray-900">解析成功</h3>
                  <p className="text-sm text-gray-500">
                    共识别到 {parseResult.total} 条展品数据
                  </p>
                </div>
              </div>
              <button
                onClick={handleImport}
                disabled={importing}
                className="btn btn-primary flex items-center gap-2"
              >
                {importing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                确认导入
              </button>
            </div>
          </div>

          {/* 数据预览表格 */}
          <div className="table-container max-h-96">
            <table className="table">
              <thead>
                <tr>
                  <th>序号</th>
                  <th>展品名称</th>
                  <th>展商</th>
                  <th>国别</th>
                  <th>类别</th>
                  <th>介绍</th>
                </tr>
              </thead>
              <tbody>
                {parseResult.exhibits.slice(0, 20).map((exhibit, idx) => (
                  <tr key={idx}>
                    <td>{idx + 1}</td>
                    <td className="font-medium text-gray-900">{exhibit.name}</td>
                    <td>{exhibit.exhibitor}</td>
                    <td>{exhibit.country}</td>
                    <td>{exhibit.category}</td>
                    <td className="max-w-xs truncate">{exhibit.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {parseResult.total > 20 && (
            <div className="p-4 text-center text-gray-500 border-t border-gray-100">
              还有 {parseResult.total - 20} 条数据未显示...
            </div>
          )}

          {/* 解析错误 */}
          {parseResult.errors.length > 0 && (
            <div className="p-4 bg-yellow-50 border-t border-yellow-200">
              <h4 className="font-medium text-yellow-800 mb-2">
                部分行解析失败（{parseResult.errors.length} 行）
              </h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                {parseResult.errors.slice(0, 5).map((err, idx) => (
                  <li key={idx}>第 {err.row} 行: {err.error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Excel格式说明 */}
      <div className="card p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Excel格式要求</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div className="p-3 bg-gray-50 rounded-lg">
            <span className="font-medium text-gray-700">展品名称</span>
            <span className="text-gray-500 ml-2">必填</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <span className="font-medium text-gray-700">展商</span>
            <span className="text-gray-500 ml-2">展商名称</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <span className="font-medium text-gray-700">展商国别</span>
            <span className="text-gray-500 ml-2">国家/地区</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <span className="font-medium text-gray-700">展品类别</span>
            <span className="text-gray-500 ml-2">分类标签</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <span className="font-medium text-gray-700">展品介绍</span>
            <span className="text-gray-500 ml-2">详细描述</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <span className="font-medium text-gray-700">展品图片</span>
            <span className="text-gray-500 ml-2">图片URL</span>
          </div>
        </div>
      </div>
    </div>
  );
}

