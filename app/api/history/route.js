import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const YH = 'https://query1.finance.yahoo.com/v8/finance/chart';

// 가격 추이 차트용 시계열 데이터. 키 없는 공개 API.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol');
  const range = searchParams.get('range') || '1mo';
  const interval = searchParams.get('interval') || '1d';

  if (!symbol) {
    return NextResponse.json({ error: 'symbol required' }, { status: 400 });
  }

  try {
    const url = `${YH}/${encodeURIComponent(symbol)}?interval=${interval}&range=${range}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      cache: 'no-store',
    });
    if (!res.ok) return NextResponse.json({ ok: false, symbol, points: [] });

    const json = await res.json();
    const result = json?.chart?.result?.[0];
    const ts = result?.timestamp || [];
    const closes = result?.indicators?.quote?.[0]?.close || [];

    const points = ts
      .map((t, i) => ({ t, c: closes[i] }))
      .filter((p) => typeof p.c === 'number');

    return NextResponse.json(
      { ok: points.length > 0, symbol, points },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ ok: false, symbol, points: [] });
  }
}
