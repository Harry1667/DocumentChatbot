'use client';

import { useState } from 'react';
import { UploadZone } from '@/components/UploadZone';
import { ChatWindow } from '@/components/ChatWindow';

type DocInfo = { filename: string; numPages: number; chunkCount: number };

export default function Home() {
  const [doc, setDoc] = useState<DocInfo | null>(null);

  return (
    <div className="flex min-h-screen flex-col items-center bg-gradient-to-b from-gray-50 to-white px-4 py-8">
      {/* Header */}
      <header className="mb-8 w-full max-w-5xl text-center">
        <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
          📄 RAG Document Chatbot
        </h1>
        <p className="mt-2 text-gray-600">
          上傳 PDF，AI 精準引述第幾頁 — 告別幻覺
        </p>
      </header>

      {/* Body */}
      <section className="flex w-full max-w-3xl flex-1 items-start justify-center">
        {doc ? (
          <ChatWindow doc={doc} onReset={() => setDoc(null)} />
        ) : (
          <div className="w-full">
            <UploadZone onUploaded={setDoc} />
            <div className="mt-6 grid grid-cols-1 gap-3 text-sm text-gray-600 sm:grid-cols-3">
              <Feature emoji="🔍" title="精準檢索" desc="向量搜尋找出最相關段落" />
              <Feature emoji="📑" title="頁碼引用" desc="每個回答附上來源頁碼" />
              <Feature emoji="🛡️" title="拒絕幻覺" desc="找不到就直接說沒有" />
            </div>
          </div>
        )}
      </section>

      <footer className="mt-8 text-xs text-gray-400">
        Demo by Next.js + proxycli + 記憶體向量檢索
      </footer>
    </div>
  );
}

function Feature({ emoji, title, desc }: { emoji: string; title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="text-lg">{emoji}</div>
      <div className="mt-1 font-medium text-gray-900">{title}</div>
      <div className="text-xs text-gray-500">{desc}</div>
    </div>
  );
}
