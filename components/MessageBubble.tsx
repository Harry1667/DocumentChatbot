'use client';

import { SourceCard, type Source } from './SourceCard';

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;          // markdown 原文（給使用者氣泡用）
  html?: string;            // server 端已渲染好的 HTML（含 KaTeX）
  sources?: Source[];
  pending?: boolean;
};

export function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-blue-600 text-white'
            : 'bg-white border border-gray-200 text-gray-900'
        }`}
      >
        {isUser ? (
          <div className="whitespace-pre-wrap">{message.content}</div>
        ) : message.pending ? (
          <div className="text-gray-400">思考中...</div>
        ) : (
          <div
            className="markdown-body"
            dangerouslySetInnerHTML={{ __html: message.html || '' }}
          />
        )}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-3 flex flex-col gap-1.5">
            {message.sources.map((s, i) => (
              <SourceCard key={i} source={s} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
