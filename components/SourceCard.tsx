'use client';

import { useState } from 'react';
import { FileText, ChevronDown, ChevronUp } from 'lucide-react';

export type Source = {
  filename: string;
  page: number;
  content: string;
  similarity: number;
};

const PREVIEW_LEN = 240;

// 顯示用清理。不影響原始 chunk（embedding 與 LLM 拿到的還是原文）。
// 策略：把連續的「非中文 token」（公式殘骸）合併成「［公式片段］」。
// 中文一定保留，這樣讀者還是能看出大致語意。
const CJK = /[一-鿿㐀-䶿]/;

function isMathLike(token: string): boolean {
  if (CJK.test(token)) return false;
  // 純英文字母 ≥3 字 → 文字錨點（roman 字、變數名、單位）
  if (/^[A-Za-z]+$/.test(token) && token.length >= 3) return false;
  // 其餘非中文 token（單字母、含數字、含數學符號、亂碼）全當公式碎片
  return true;
}

function cleanForDisplay(text: string): string {
  let s = text.replace(/_{3,}/g, ' ');
  const tokens = s.split(/(\s+)/); // 保留空白
  const out: string[] = [];
  let mathRun = 0;
  for (const tok of tokens) {
    if (/^\s+$/.test(tok)) {
      out.push(tok);
      continue;
    }
    if (isMathLike(tok)) {
      mathRun++;
      out.push(tok);
    } else {
      // 結算前面的 math run：≥4 個 token 就合併
      if (mathRun >= 3) {
        // 回頭把 mathRun 個 token + 中間空白替換掉
        let removed = 0;
        let removeCount = 0;
        for (let i = out.length - 1; i >= 0 && removed < mathRun; i--) {
          removeCount++;
          if (!/^\s+$/.test(out[i])) removed++;
        }
        // 移除被計入 mathRun 的最後一段 + 內部空白
        const target = tok;
        out.splice(out.length - removeCount, removeCount, '［…公式片段…］');
        out.push(' ', target);
      } else {
        out.push(tok);
      }
      mathRun = 0;
    }
  }
  if (mathRun >= 4) {
    let removed = 0;
    let removeCount = 0;
    for (let i = out.length - 1; i >= 0 && removed < mathRun; i--) {
      removeCount++;
      if (!/^\s+$/.test(out[i])) removed++;
    }
    out.splice(out.length - removeCount, removeCount, '［…公式片段…］');
  }
  s = out.join('');
  s = s.replace(/\s{2,}/g, ' ');
  s = s.replace(/(［…公式片段…］\s*){2,}/g, '［…公式片段…］ ');
  return s.trim();
}

export function SourceCard({ source, index }: { source: Source; index: number }) {
  const [open, setOpen] = useState(false);
  const cleanedFull = cleanForDisplay(source.content);
  const preview =
    cleanedFull.length > PREVIEW_LEN
      ? cleanedFull.slice(0, PREVIEW_LEN) + '…'
      : cleanedFull;
  // 相似度顏色提示：>70 綠、50-70 黃、<50 灰
  const sim = source.similarity;
  const simColor =
    sim >= 0.7 ? 'text-emerald-600' : sim >= 0.5 ? 'text-amber-600' : 'text-gray-400';

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 text-sm">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-gray-100"
      >
        <span className="flex min-w-0 items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-gray-500" />
          <span className="shrink-0 font-medium">來源 {index + 1}</span>
          <span className="truncate text-gray-600">
            {source.filename} · 第 {source.page} 頁
          </span>
          <span className={`shrink-0 text-xs ${simColor}`}>
            相似度 {(sim * 100).toFixed(0)}%
          </span>
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-gray-500" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
        )}
      </button>
      {!open && (
        <div className="border-t border-gray-200 px-3 py-2 text-xs text-gray-500 line-clamp-2">
          {preview}
        </div>
      )}
      {open && (
        <div className="max-h-64 overflow-y-auto whitespace-pre-wrap border-t border-gray-200 px-3 py-2 text-gray-700">
          {cleanedFull}
        </div>
      )}
    </div>
  );
}
