// 在 server 端把 markdown 轉成 HTML（含 KaTeX 渲染），前端 dangerouslySetInnerHTML
// 這樣不依賴 client-side ReactMarkdown，避免任何 hydration / bundling 風險

import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';

// 給 KaTeX 用的 sanitize schema：允許它需要的 class / style / svg / math 元素
const katexSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    '*': [
      ...(defaultSchema.attributes?.['*'] || []),
      'className',
      'style',
      'ariaHidden',
    ],
    span: [
      ...(defaultSchema.attributes?.span || []),
      'className',
      'style',
    ],
    math: ['xmlns'],
    annotation: ['encoding'],
  },
  tagNames: [
    ...(defaultSchema.tagNames || []),
    'math',
    'mrow',
    'mi',
    'mo',
    'mn',
    'msub',
    'msup',
    'mfrac',
    'msqrt',
    'mtext',
    'semantics',
    'annotation',
    'svg',
    'path',
    'line',
  ],
};

// LLM 偶爾用 \(...\) / \[...\]，normalize 成 $...$ 給 remark-math 認
function normalizeMath(text: string): string {
  return text
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `$$${m}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m}$`);
}

export async function renderMarkdownToHtml(md: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeKatex, { strict: false })
    .use(rehypeSanitize, katexSchema)
    .use(rehypeStringify)
    .process(normalizeMath(md));
  return String(file);
}
