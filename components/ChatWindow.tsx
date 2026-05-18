'use client';

import { useEffect, useRef, useState } from 'react';
import { Send, RotateCcw, FileText } from 'lucide-react';
import { MessageBubble, type Message } from './MessageBubble';
import type { Source } from './SourceCard';

type DocInfo = { filename: string; numPages: number; chunkCount: number };

type Props = {
  doc: DocInfo;
  onReset: () => void;
};

const SUGGESTIONS = [
  '請用一段話總結這份文件',
  '文件中最關鍵的 3 個重點是什麼？',
  '有提到什麼日期或截止時間嗎？',
];

export function ChatWindow({ doc, onReset }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  async function send(question: string) {
    if (!question.trim() || loading) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: question.trim(),
    };
    const assistantId = crypto.randomUUID();
    const placeholder: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      pending: true,
    };
    setMessages((prev) => [...prev, userMsg, placeholder]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim() }),
      });
      const data = (await res.json()) as {
        html?: string;
        markdown?: string;
        sources?: Source[];
        error?: string;
      };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'API 失敗');
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: data.markdown || '',
                html: data.html || '',
                sources: data.sources || [],
                pending: false,
              }
            : m
        )
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知錯誤';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: `❌ ${message}`, html: '', pending: false }
            : m
        )
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    if (!confirm('確定要清除這份文件並重新上傳？')) return;
    await fetch('/api/reset', { method: 'POST' });
    onReset();
  }

  return (
    <div className="flex h-[calc(100vh-6rem)] w-full max-w-5xl flex-col gap-4 md:flex-row">
      {/* 文件資訊 */}
      <aside className="w-full shrink-0 rounded-2xl border border-gray-200 bg-white p-4 md:w-64">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-500">
          <FileText className="h-4 w-4" />
          目前文件
        </div>
        <div className="break-words text-sm font-semibold">{doc.filename}</div>
        <div className="mt-2 text-xs text-gray-500">
          {doc.numPages} 頁 · {doc.chunkCount} 個段落
        </div>
        <button
          onClick={handleReset}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"
        >
          <RotateCcw className="h-4 w-4" />
          清除並重新上傳
        </button>
      </aside>

      {/* 對話區 */}
      <main className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <div className="text-lg font-medium text-gray-700">
                文件已就緒，問點什麼吧
              </div>
              <div className="flex flex-col gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 hover:border-blue-400 hover:text-blue-700"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {messages.map((m) => (
                <MessageBubble key={m.id} message={m} />
              ))}
            </div>
          )}
        </div>

        {/* 輸入框 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex gap-2 border-t border-gray-200 bg-white p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="輸入問題..."
            disabled={loading}
            className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-gray-100"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            送出
          </button>
        </form>
      </main>
    </div>
  );
}
