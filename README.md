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

---

## English

Upload a PDF and ask questions. The AI cites the exact page it answered from — built to fight hallucinations in enterprise doc Q&A.

### Tech stack
- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **proxycli** (`clip.twloop.com`) — chat + embedding via bearer token
- **In-memory vector store** — no external DB; single-process demo, clears on restart
- pdfjs-dist — PDF parsing with page numbers preserved

### Quick start

#### 1. Install
```bash
npm install
```

#### 2. Env vars
Copy `.env.local.example` to `.env.local`:
```
PROXYCLI_BASE_URL=https://clip.twloop.com
PROXYCLI_TOKEN=<your proxycli token>
PROXYCLI_PROJECT=harry-documentchatbot
```

#### 3. Run
```bash
npm run dev
```
Open http://localhost:3000

### Flow
1. Upload a PDF (up to 10 pages, < 5MB)
2. Wait for vectorization (10–30 s)
3. Ask anything in chat
4. Each answer includes "Source: xxx.pdf page X" — expandable to the original passage

### Project structure
```
app/
├── api/
│   ├── upload/route.ts   # PDF upload + parse + vectorize → in-memory store
│   ├── chat/route.ts     # retrieval + LLM streaming
│   └── reset/route.ts    # clear memory
├── page.tsx              # main view (upload / chat toggle)
└── layout.tsx
components/
├── UploadZone.tsx
├── ChatWindow.tsx
├── MessageBubble.tsx
└── SourceCard.tsx
lib/
├── store.ts              # in-memory vector store + cosine similarity search
├── proxycli.ts           # proxycli REST client (chat / chatStream / embed)
├── pdf.ts                # PDF parse + chunking (with page numbers)
└── rag.ts                # retrieval + prompt assembly
```

### proxycli endpoints
| Purpose | Endpoint | Notes |
|---------|----------|-------|
| LLM Q&A (streaming) | `POST /api/chat/stream` | SSE, parsed by `lib/proxycli.ts:chatStream` |
| Embedding | `POST /api/embed` | Assumed schema: `{input: string[]}` → `{embeddings: number[][]}`; verify against official docs |

### Notes
- Single-process demo: each upload clears previous data
- Scanned PDFs (no text layer) won't work; OCR them first
- Citations below 70% similarity usually mean the doc doesn't contain the answer
- **State is lost on process restart** (in-memory store) — fine for demo, just re-upload
- The real proxycli `/api/embed` schema may need adjustment after verifying with a live token
