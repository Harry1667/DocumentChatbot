import { NextResponse } from 'next/server';
import { clearStore } from '@/lib/store';

export const runtime = 'nodejs';

export async function POST() {
  clearStore();
  return NextResponse.json({ ok: true });
}
