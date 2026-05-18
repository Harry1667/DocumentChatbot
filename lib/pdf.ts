// 在伺服器端用 unpdf 解析 PDF，保留頁碼

export type PageChunk = {
  content: string;
  page: number;
};

const CHUNK_SIZE = 500; // 字元數，約 ~150 token
const CHUNK_OVERLAP = 150;

// 清理 PDF 抽取出來的文字噪音
// 1. 連續重複的中文字（PDF 為了模擬粗體會重複 4-5 次）→ 壓回單個
//    例：「角速度角速度角速度角速度」→「角速度」
// 2. 多重空白合併
// 3. 移除常見頁碼/裝飾符號雜訊
function cleanPageText(raw: string): string {
  let s = raw.replace(/\s+/g, ' ').trim();
  // 重複的單一中文字：「角角角角」→「角」
  s = s.replace(/([一-鿿])\1{2,}/g, '$1');
  // 重複的 2-4 字詞：「角速度角速度角速度」→「角速度」
  s = s.replace(/([一-鿿]{2,4})(?:\1){1,}/g, '$1');
  // 重複的標點：「：：：：」→「：」
  s = s.replace(/([：。，、；！？:,.;!?])\1{1,}/g, '$1');
  return s.trim();
}

// 將一頁文字切成多個 chunk
function splitPageText(text: string, page: number): PageChunk[] {
  const clean = cleanPageText(text);
  if (!clean) return [];

  const chunks: PageChunk[] = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(start + CHUNK_SIZE, clean.length);
    const slice = clean.slice(start, end).trim();
    if (slice) chunks.push({ content: slice, page });
    if (end >= clean.length) break;
    start = end - CHUNK_OVERLAP;
  }
  return chunks;
}

// 解析 PDF Buffer，回傳每頁的 chunks（含頁碼）
export async function parsePdfToChunks(buffer: Buffer): Promise<{
  numPages: number;
  chunks: PageChunk[];
}> {
  const { extractText, getDocumentProxy } = await import('unpdf');
  const uint8 = new Uint8Array(buffer);
  const pdf = await getDocumentProxy(uint8);
  const numPages = pdf.numPages;

  const { text } = await extractText(pdf, { mergePages: false });
  const pages = Array.isArray(text) ? text : [text];

  const allChunks: PageChunk[] = [];
  for (let i = 0; i < pages.length; i++) {
    allChunks.push(...splitPageText(pages[i] ?? '', i + 1));
  }

  return { numPages, chunks: allChunks };
}
