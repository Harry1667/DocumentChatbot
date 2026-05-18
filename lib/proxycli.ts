// proxycli REST client（https://clip.twloop.com）
// 取代原本的 OpenAI 直連，所有 AI 流量走 proxycli

const BASE = process.env.PROXYCLI_BASE_URL || 'https://clip.twloop.com';
const TOKEN = process.env.PROXYCLI_TOKEN || '';
const PROJECT = process.env.PROXYCLI_PROJECT || 'rag-doc-chatbot';

if (!TOKEN && process.env.NODE_ENV !== 'test') {
  console.warn('[proxycli] PROXYCLI_TOKEN 未設定');
}

function headers(): Record<string, string> {
  return {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json',
  };
}

// ----------------------------------------------------------------------------
// /api/chat — 一般問答（非 streaming）
// ----------------------------------------------------------------------------
export type ChatRequest = {
  prompt: string;
  system?: string;
  provider?: string;       // 不指定走 auto fallback
  model?: string;
  effort?: 'low' | 'medium' | 'high';
  group?: string;
  temperature?: number;
  max_tokens?: number;
};

export type ChatResponse = {
  ok: boolean;
  content: string;
  input_tokens: number;
  output_tokens: number;
  latency_ms: number;
  actual_provider: string;
  actual_model: string;
  tokens_estimated?: boolean;
  error?: string;
  error_code?: string;
};

export async function chat(req: ChatRequest): Promise<ChatResponse> {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      ...req,
      project: PROJECT,
      group: req.group ?? 'chat',
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`proxycli /api/chat ${res.status}: ${text}`);
  }
  return res.json();
}

// ----------------------------------------------------------------------------
// /api/chat/stream — SSE streaming
// proxycli 走 SSE：data: {"delta":"..."} ... data: {"done":true,"actual_provider":...}
// ----------------------------------------------------------------------------
export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; actual_provider?: string; actual_model?: string }
  | { type: 'error'; error: string };

export async function *chatStream(req: ChatRequest): AsyncGenerator<StreamEvent> {
  const res = await fetch(`${BASE}/api/chat/stream`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      ...req,
      project: PROJECT,
      group: req.group ?? 'chat',
    }),
  });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '');
    yield { type: 'error', error: `proxycli stream ${res.status}: ${text}` };
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const state = { buf: '' };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    state.buf += decoder.decode(value, { stream: true });
    const lines = state.buf.split('\n');
    state.buf = lines.pop() ?? '';
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const obj = JSON.parse(payload);
        if (obj.done) {
          yield {
            type: 'done',
            actual_provider: obj.actual_provider,
            actual_model: obj.actual_model,
          };
        } else if (typeof obj.delta === 'string') {
          yield { type: 'delta', text: obj.delta };
        } else if (typeof obj.content === 'string') {
          yield { type: 'delta', text: obj.content };
        } else if (obj.error) {
          yield { type: 'error', error: String(obj.error) };
        }
      } catch {
        // 忽略解析失敗的行
      }
    }
  }
}

// ----------------------------------------------------------------------------
// /api/embed — 文字向量化
//   request:  { text: string, project, group }   ⚠️ 單一字串，不接受 array
//   response: { ok, embedding: number[], dimensions }
// proxycli 一次只能一條，要批次就並行多個請求。維度目前是 3072。
// ----------------------------------------------------------------------------
const EMBED_CONCURRENCY = 8;

async function embedOne(text: string): Promise<number[]> {
  const res = await fetch(`${BASE}/api/embed`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      text,
      project: PROJECT,
      group: 'embed',
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`proxycli /api/embed ${res.status}: ${body}`);
  }
  const data = await res.json();
  if (!Array.isArray(data.embedding)) {
    throw new Error(`/api/embed 回傳格式不認得: ${JSON.stringify(data).slice(0, 200)}`);
  }
  return data.embedding as number[];
}

export async function embed(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const out: number[][] = new Array(texts.length);
  // 並行池，最多 EMBED_CONCURRENCY 條同時跑
  let cursor = 0;
  async function worker() {
    while (cursor < texts.length) {
      const i = cursor++;
      out[i] = await embedOne(texts[i]);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(EMBED_CONCURRENCY, texts.length) }, worker)
  );
  return out;
}
