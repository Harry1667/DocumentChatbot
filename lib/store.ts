// 記憶體向量儲存。單檔 demo，每次上傳會清空舊資料。
// 進程重啟會消失 — 對這個 demo 沒影響（本來就是 reset & re-upload）。

export type Chunk = {
  content: string;
  page: number;
  filename: string;
  embedding: number[];
};

export type ChunkHit = {
  content: string;
  page: number;
  filename: string;
  similarity: number;
};

type Store = {
  filename: string | null;
  numPages: number;
  chunks: Chunk[];
};

// Next.js dev server 在 HMR 時會重載模組，用 globalThis 保留資料。
declare global {
  var __ragStore: Store | undefined;
}

const store: Store = (globalThis.__ragStore ??= {
  filename: null,
  numPages: 0,
  chunks: [],
});

export function clearStore() {
  store.filename = null;
  store.numPages = 0;
  store.chunks = [];
}

export function setDocument(filename: string, numPages: number, chunks: Chunk[]) {
  store.filename = filename;
  store.numPages = numPages;
  store.chunks = chunks;
}

export function getStoreInfo(): { filename: string | null; numPages: number; chunkCount: number } {
  return {
    filename: store.filename,
    numPages: store.numPages,
    chunkCount: store.chunks.length,
  };
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

export function searchChunks(queryEmbedding: number[], topK = 5): ChunkHit[] {
  if (store.chunks.length === 0) return [];
  const scored = store.chunks.map((c) => ({
    content: c.content,
    page: c.page,
    filename: c.filename,
    similarity: cosineSimilarity(queryEmbedding, c.embedding),
  }));
  scored.sort((a, b) => b.similarity - a.similarity);
  return scored.slice(0, topK);
}
