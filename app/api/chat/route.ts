import { NextRequest, NextResponse } from 'next/server';
import { chat } from '@/lib/proxycli';
import { retrieveChunks, buildContext, SYSTEM_PROMPT } from '@/lib/rag';
import { renderMarkdownToHtml } from '@/lib/render-md';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { question } = (await req.json()) as { question?: string };
    if (!question || typeof question !== 'string') {
      return NextResponse.json({ error: '缺少 question' }, { status: 400 });
    }

    // 1. 檢索
    const chunks = await retrieveChunks(question, 5);

    // 2. 沒結果直接回
    if (chunks.length === 0) {
      const html = await renderMarkdownToHtml('文件中找不到相關資訊。');
      return NextResponse.json({ html, markdown: '文件中找不到相關資訊。', sources: [] });
    }

    // 3. 組 context 與來源
    const context = buildContext(chunks);
    const sources = chunks.map((c) => ({
      filename: c.filename,
      page: c.page,
      content: c.content,
      similarity: c.similarity,
    }));

    // 4. 呼叫 proxycli（非 streaming）
    const resp = await chat({
      prompt: `參考資料：\n${context}\n\n問題：${question}`,
      system: SYSTEM_PROMPT,
      temperature: 0.2,
      group: 'rag-chat',
    });

    const markdown = resp.content || '';
    const html = await renderMarkdownToHtml(markdown);

    return NextResponse.json({
      html,
      markdown,
      sources,
      actual_provider: resp.actual_provider,
      actual_model: resp.actual_model,
    });
  } catch (err) {
    console.error('[chat] error:', err);
    const message = err instanceof Error ? err.message : '未知錯誤';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
