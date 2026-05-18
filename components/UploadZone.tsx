'use client';

import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, Loader2 } from 'lucide-react';

type Props = {
  onUploaded: (info: { filename: string; numPages: number; chunkCount: number }) => void;
};

export function UploadZone({ onUploaded }: Props) {
  const [status, setStatus] = useState<'idle' | 'uploading' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [progressLabel, setProgressLabel] = useState('上傳中...');

  const onDrop = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;

      setStatus('uploading');
      setError(null);
      setProgressLabel('上傳中...');

      // 模擬幾個階段標籤（實際後端是一條 API）
      const timers: NodeJS.Timeout[] = [];
      timers.push(setTimeout(() => setProgressLabel('解析 PDF...'), 800));
      timers.push(setTimeout(() => setProgressLabel('切分文字...'), 2000));
      timers.push(setTimeout(() => setProgressLabel('產生向量並儲存...'), 3500));

      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || '上傳失敗');
        onUploaded({
          filename: data.filename,
          numPages: data.numPages,
          chunkCount: data.chunkCount,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '未知錯誤';
        setError(message);
        setStatus('error');
      } finally {
        timers.forEach(clearTimeout);
      }
    },
    [onUploaded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: false,
    maxSize: 5 * 1024 * 1024,
    disabled: status === 'uploading',
  });

  if (status === 'uploading') {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-gray-300 bg-white/50 p-12 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
        <div className="text-lg font-medium">{progressLabel}</div>
        <div className="text-sm text-gray-500">大檔案可能需要 10-30 秒</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        {...getRootProps()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-12 text-center transition ${
          isDragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-white hover:border-gray-400 hover:bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="h-12 w-12 text-gray-400" />
        <div className="text-lg font-semibold">
          {isDragActive ? '放開以上傳' : '拖拉 PDF 到此或點擊上傳'}
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <FileText className="h-4 w-4" />
          PDF · 最多 10 頁 · 小於 5MB
        </div>
      </div>
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          ❌ {error}
        </div>
      )}
    </div>
  );
}
