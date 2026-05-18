import { NextRequest, NextResponse } from 'next/server';
import { parsePdfToChunks } from '@/lib/pdf';
import { embed } from '@/lib/proxycli';
import { setDocument, type Chunk } from '@/lib/store';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_PAGES = 10;
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: '未提供檔案' }, { status: 400 });
    }
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: '只接受 PDF' }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: '檔案超過 5MB' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // 解析 PDF
    const { numPages, chunks } = await parsePdfToChunks(buffer);
    if (numPages > MAX_PAGES) {
      return NextResponse.json(
        { error: `Demo 限制 ${MAX_PAGES} 頁，這份 PDF 有 ${numPages} 頁` },
        { status: 400 }
      );
    }
    if (chunks.length === 0) {
      return NextResponse.json(
        { error: 'PDF 沒有可解析的文字（可能是掃描檔）' },
        { status: 400 }
      );
    }

    // 向量化（分批 32 條一次）
    const BATCH = 32;
    const stored: Chunk[] = [];
    for (let i = 0; i < chunks.length; i += BATCH) {
      const batch = chunks.slice(i, i + BATCH);
      const embeddings = await embed(batch.map((c) => c.content));
      for (let j = 0; j < batch.length; j++) {
        stored.push({
          content: batch[j].content,
          page: batch[j].page,
          filename: file.name,
          embedding: embeddings[j],
        });
      }
    }

    setDocument(file.name, numPages, stored);

    return NextResponse.json({
      ok: true,
      filename: file.name,
      numPages,
      chunkCount: stored.length,
    });
  } catch (err) {
    console.error('[upload] error:', err);
    const message = err instanceof Error ? err.message : '未知錯誤';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
