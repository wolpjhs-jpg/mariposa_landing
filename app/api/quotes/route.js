import { NextResponse } from 'next/server';

// 항상 실시간으로 가져온다 (캐시 금지)
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const YH = 'https://query1.finance.yahoo.com/v8/finance/chart';

// 야후 파이낸스 v8 chart 엔드포인트는 API 키가 필요 없는 공개 API.
// 종목 1개씩 조회해서 현재가/전일종가/등락을 계산한다.
async function fetchQuote(symbol) {
  try {
    const url = `${YH}/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      cache: 'no-store',
    });
    if (!res.ok) return { symbol, ok: false };

    const json = await res.json();
    const meta = json?.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== 'number') {
      return { symbol, ok: false };
    }

    const price = meta.regularMarketPrice;
    const prev =
      typeof meta.chartPreviousClose === 'number'
        ? meta.chartPreviousClose
        : typeof meta.previousClose === 'number'
        ? meta.previousClose
        : null;

    const change = prev != null ? price - prev : null;
    const changePercent =
      prev != null && prev !== 0 ? (change / prev) * 100 : null;

    return {
      symbol,
      ok: true,
      price,
      previousClose: prev,
      change,
      changePercent,
      currency: meta.currency ?? null,
      marketTime: typeof meta.regularMarketTime === 'number' ? meta.regularMarketTime : null,
      shortName: meta.shortName ?? meta.longName ?? symbol,
    };
  } catch {
    return { symbol, ok: false };
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbolsParam = searchParams.get('symbols');
  if (!symbolsParam) {
    return NextResponse.json({ error: 'symbols query required' }, { status: 400 });
  }

  const symbols = symbolsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const quotes = await Promise.all(symbols.map(fetchQuote));

  return NextResponse.json(
    { fetchedAt: Date.now(), quotes },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
