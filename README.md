# RAG Document Chatbot

上傳 PDF，AI 精準引述第幾頁的內容 — 解決企業文件問答的幻覺問題。

## 技術棧
- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **proxycli** (`clip.twloop.com`) — chat + embedding，走 Bearer token
- **記憶體向量儲存** — 不依賴外部 DB，單檔 demo 重啟即清空
- pdfjs-dist — 解析 PDF（保留頁碼）

## 快速開始

### 1. 安裝依賴
```bash
npm install
```

### 2. 設定環境變數
複製 `.env.local.example` 為 `.env.local`，填入：
```
PROXYCLI_BASE_URL=https://clip.twloop.com
PROXYCLI_TOKEN=<你的 proxycli token>
PROXYCLI_PROJECT=harry-documentchatbot
```

### 3. 啟動
```bash
npm run dev
```
打開 http://localhost:3000

## 使用流程
1. 上傳一份 PDF（最多 10 頁，< 5MB）
2. 等待向量化完成（10-30 秒）
3. 在聊天介面提問
4. AI 回答後會附上「來源：xxx.pdf 第 X 頁」，可展開原文

## 專案結構
```
app/
├── api/
│   ├── upload/route.ts   # PDF 上傳 + 解析 + 向量化 → 存進記憶體
│   ├── chat/route.ts     # 檢索 + LLM streaming
│   └── reset/route.ts    # 清空記憶體
├── page.tsx              # 主畫面（上傳 / 聊天切換）
└── layout.tsx
components/
├── UploadZone.tsx
├── ChatWindow.tsx
├── MessageBubble.tsx
└── SourceCard.tsx
lib/
├── store.ts              # 記憶體向量 store + cosine similarity 搜尋
├── proxycli.ts           # proxycli REST client (chat / chatStream / embed)
├── pdf.ts                # PDF 解析 + chunking（保留頁碼）
└── rag.ts                # 檢索 + prompt 組裝
```

## proxycli 端點對應
| 用途 | 端點 | 備註 |
|------|------|------|
| LLM 問答 (streaming) | `POST /api/chat/stream` | SSE，由 `lib/proxycli.ts:chatStream` 解析 |
| Embedding | `POST /api/embed` | 假設 schema：`{input: string[]}` → `{embeddings: number[][]}`；拿到官方文件後校對 |

## 注意事項
- 單檔 Demo：每次上傳會清空舊資料
- 掃描型 PDF（無文字層）無法處理，需先 OCR
- 引用相似度低於 70% 通常表示文件中找不到相關內容
- **進程重啟後資料消失**（記憶體 store）— 對 demo 沒影響，重新上傳即可
- proxycli `/api/embed` 的實際 schema 需用真實 token 驗證後可能要微調
