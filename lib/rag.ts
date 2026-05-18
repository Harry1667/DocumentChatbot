import { embed } from './proxycli';
import { searchChunks, type ChunkHit } from './store';

// 用問題向量到記憶體 store 撈最相關的 chunks
export async function retrieveChunks(
  query: string,
  topK = 8
): Promise<ChunkHit[]> {
  const [queryEmbedding] = await embed([query]);
  return searchChunks(queryEmbedding, topK);
}

// 把檢索到的 chunks 組成 system prompt 的 context
export function buildContext(chunks: ChunkHit[]): string {
  if (chunks.length === 0) return '（沒有找到相關內容）';
  return chunks
    .map(
      (c, i) =>
        `[來源 ${i + 1}｜檔名: ${c.filename}｜第 ${c.page} 頁]\n${c.content}`
    )
    .join('\n\n');
}

export const SYSTEM_PROMPT = `你是一個嚴謹的文件問答助手。

規則：
1. **盡量根據「參考資料」回答問題**，即使資料看起來不完整或有些字元噪音（PDF 抽文字常有重複字、亂碼），仍要從中找出關鍵內容回答。
2. 回答後必須以「來源：檔名 第 X 頁」格式列出實際參考的頁碼。
3. 只有在資料明顯完全無關時，才回覆：「文件中找不到相關資訊」。
4. 數學式請用 LaTeX，行間用 \`$$ ... $$\`，行內用 \`$ ... $\`。不要用 \`\\(\` 或 \`\\[\`。
5. 用使用者提問的語言回答（中文問就用繁體中文）。
6. 回答簡潔、條列、不要冗詞；不要重複問題、不要客套開場。`;
