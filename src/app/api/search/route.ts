import { NextResponse } from 'next/server';
import { search } from '@/lib/data';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q') || '';
  try {
    return NextResponse.json({ hits: await search(q) }, { headers: { 'cache-control': 'public, max-age=60' } });
  } catch {
    return NextResponse.json({ hits: [] }, { status: 200 });
  }
}
