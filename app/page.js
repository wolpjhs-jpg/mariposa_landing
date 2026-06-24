'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// ── 조회 대상 (모두 야후 파이낸스 심볼) ─────────────────────────
const INDICES = [
  { symbol: '^GSPC', label: 'S&P 500' },
  { symbol: '^IXIC', label: '나스닥' },
  { symbol: '^DJI', label: '다우' },
];

// 국내주식 (야후 심볼: 종목코드.KS, 통화 KRW)
const KOREAN = [
  { symbol: '005930.KS', label: '삼성전자' },
  { symbol: '000660.KS', label: 'SK하이닉스' },
  { symbol: '005380.KS', label: '현대차' },
];

// 해외주식 (미국 상장, 통화 USD)
const STOCKS = [
  { symbol: 'AAPL', label: '애플' },
  { symbol: 'MSFT', label: '마이크로소프트' },
  { symbol: 'NVDA', label: '엔비디아' },
  { symbol: 'SNDK', label: '샌디스크' },
  { symbol: 'GOOGL', label: '알파벳' },
  { symbol: 'AMZN', label: '아마존' },
  { symbol: 'TSLA', label: '테슬라' },
  { symbol: 'META', label: '메타' },
];

const FX = [{ symbol: 'KRW=X', label: '원/달러 환율' }];

const ALL = [...INDICES, ...KOREAN, ...STOCKS, ...FX];
const LABELS = Object.fromEntries(ALL.map((x) => [x.symbol, x.label]));
const REFRESH_MS = 30_000;

// 날짜로 결정되는 동기부여 문구 (같은 날엔 항상 같은 문구, 자정 지나면 교체)
const QUOTES = [
  '시장은 인내심 없는 사람의 돈을 인내심 있는 사람에게 옮긴다. — 워런 버핏',
  '남들이 욕심낼 때 두려워하고, 남들이 두려워할 때 욕심내라. — 워런 버핏',
  '가격은 당신이 지불하는 것이고, 가치는 당신이 얻는 것이다. — 워런 버핏',
  '위험은 자신이 무엇을 하는지 모르는 데서 온다. — 워런 버핏',
  '시간은 훌륭한 기업의 친구이고, 평범한 기업의 적이다. — 워런 버핏',
  "투자에서 가장 위험한 말은 '이번엔 다르다'이다. — 존 템플턴",
  '복리는 세상에서 가장 강력한 힘이다.',
  '오늘 누군가 그늘에 앉아 쉴 수 있는 건, 오래전 누군가 나무를 심었기 때문이다.',
  '계획 없는 목표는 그저 소망일 뿐이다.',
  '느려도 좋다. 멈추지만 않으면 된다.',
  '기회는 준비된 사람에게 온다.',
  '작은 습관이 큰 차이를 만든다.',
  '꾸준함이 재능을 이긴다.',
  '오늘의 한 걸음이 내일의 거리를 만든다.',
];

function quoteOfToday() {
  const now = new Date();
  const dayOfYear = Math.floor(
    (now - new Date(now.getFullYear(), 0, 0)) / 86_400_000
  );
  const idx = (dayOfYear + now.getFullYear()) % QUOTES.length;
  return QUOTES[idx];
}

// ── 숫자 포맷 ───────────────────────────────────────────────
// 통화별 소수점 자리수: 환율은 소수 2자리, 국내주식(KRW)은 정수, 그 외 2자리
function digitsFor(symbol, currency) {
  if (symbol === 'KRW=X') return 2;
  if (currency === 'KRW') return 0;
  return 2;
}

function unitFor(currency) {
  if (currency === 'USD') return '$';
  if (currency === 'KRW') return '₩';
  return '';
}

function fmtPrice(n, digits = 2) {
  if (typeof n !== 'number' || !isFinite(n)) return '데이터 없음';
  return n.toLocaleString('ko-KR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function fmtSigned(n, digits = 2) {
  if (typeof n !== 'number' || !isFinite(n)) return null;
  const s = n.toLocaleString('ko-KR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return n > 0 ? `+${s}` : s; // 음수는 자체 부호 포함
}

function fmtTime(ms) {
  if (!ms) return '—';
  return new Date(ms).toLocaleTimeString('ko-KR', { hour12: false });
}

// ── 등락 색상 ───────────────────────────────────────────────
function trendColor(change) {
  if (typeof change !== 'number') return 'var(--muted)';
  if (change > 0) return 'var(--green)';
  if (change < 0) return 'var(--red)';
  return 'var(--muted)';
}

function arrow(change) {
  if (typeof change !== 'number') return '';
  if (change > 0) return '▲';
  if (change < 0) return '▼';
  return '■';
}

// ── 종목 카드 ───────────────────────────────────────────────
function Card({ quote, label, onClick, clickable }) {
  const ok = quote?.ok;
  const change = ok ? quote.change : null;
  const color = trendColor(change);
  const digits = ok ? digitsFor(quote.symbol, quote.currency) : 2;
  const unit = ok ? unitFor(quote.currency) : '';

  return (
    <button
      onClick={clickable ? onClick : undefined}
      style={{
        textAlign: 'left',
        background: 'var(--panel)',
        border: '1px solid var(--border)',
        borderRadius: 10,
        padding: '14px 16px',
        cursor: clickable ? 'pointer' : 'default',
        color: 'var(--text)',
        fontFamily: 'var(--mono)',
        transition: 'border-color .15s, transform .05s',
        position: 'relative',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => clickable && (e.currentTarget.style.borderColor = color)}
      onMouseLeave={(e) => clickable && (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 14, color: 'var(--text)' }}>{label}</span>
        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{quote?.symbol}</span>
      </div>

      <div style={{ marginTop: 10, fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>
        {ok ? (
          <>
            {unit}
            {fmtPrice(quote.price, digits)}
          </>
        ) : (
          <span style={{ color: 'var(--amber)' }}>데이터 없음</span>
        )}
      </div>

      <div style={{ marginTop: 6, fontSize: 13, color, minHeight: 18 }}>
        {ok && change != null ? (
          <>
            {arrow(change)} {fmtSigned(change, digits)}{' '}
            {quote.changePercent != null && (
              <span>({fmtSigned(quote.changePercent)}%)</span>
            )}
          </>
        ) : (
          <span style={{ color: 'var(--muted)' }}>등락 데이터 없음</span>
        )}
      </div>

      {clickable && (
        <div style={{ marginTop: 8, fontSize: 10, color: 'var(--muted)' }}>
          클릭 → 가격 추이
        </div>
      )}
    </button>
  );
}

// ── 섹션 ────────────────────────────────────────────────────
function Section({ title, items, quotes, onPick, clickable }) {
  return (
    <section style={{ marginBottom: 28 }}>
      <h2
        style={{
          fontSize: 12,
          letterSpacing: '0.15em',
          color: 'var(--muted)',
          textTransform: 'uppercase',
          margin: '0 0 12px',
          borderBottom: '1px solid var(--border)',
          paddingBottom: 6,
        }}
      >
        {title}
      </h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
          gap: 12,
        }}
      >
        {items.map((it) => (
          <Card
            key={it.symbol}
            label={it.label}
            quote={quotes[it.symbol] || { symbol: it.symbol, ok: false }}
            clickable={clickable}
            onClick={() => onPick && onPick(it)}
          />
        ))}
      </div>
    </section>
  );
}

// ── SVG 스파크라인 차트 ─────────────────────────────────────
function Sparkline({ points, digits = 2 }) {
  const W = 720;
  const H = 260;
  const PAD = 24;

  const path = useMemo(() => {
    if (!points || points.length < 2) return null;
    const ys = points.map((p) => p.c);
    const min = Math.min(...ys);
    const max = Math.max(...ys);
    const span = max - min || 1;
    const stepX = (W - PAD * 2) / (points.length - 1);

    const coords = points.map((p, i) => {
      const x = PAD + i * stepX;
      const y = PAD + (H - PAD * 2) * (1 - (p.c - min) / span);
      return [x, y];
    });

    const line = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const area = `${line} L${coords[coords.length - 1][0].toFixed(1)},${H - PAD} L${coords[0][0].toFixed(1)},${H - PAD} Z`;
    return { line, area, min, max, first: ys[0], last: ys[ys.length - 1] };
  }, [points]);

  if (!path) {
    return <div style={{ color: 'var(--amber)', padding: 24 }}>차트 데이터 없음</div>;
  }

  const up = path.last >= path.first;
  const stroke = up ? 'var(--green)' : 'var(--red)';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }}>
      <defs>
        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.25" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path.area} fill="url(#fill)" />
      <path d={path.line} fill="none" stroke={stroke} strokeWidth="2" />
      <text x={PAD} y={16} fill="var(--muted)" fontSize="11" fontFamily="var(--mono)">
        최고 {fmtPrice(path.max, digits)}
      </text>
      <text x={PAD} y={H - 6} fill="var(--muted)" fontSize="11" fontFamily="var(--mono)">
        최저 {fmtPrice(path.min, digits)}
      </text>
    </svg>
  );
}

// ── 차트 모달 ───────────────────────────────────────────────
function ChartModal({ item, onClose }) {
  const [state, setState] = useState({ loading: true, points: [], ok: false });
  const [range, setRange] = useState('1mo');

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    const interval = range === '1d' ? '5m' : '1d';
    fetch(`/api/history?symbol=${encodeURIComponent(item.symbol)}&range=${range}&interval=${interval}`)
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setState({ loading: false, points: d.points || [], ok: !!d.ok });
      })
      .catch(() => alive && setState({ loading: false, points: [], ok: false }));
    return () => {
      alive = false;
    };
  }, [item.symbol, range]);

  const RANGES = [
    { v: '1d', t: '1일' },
    { v: '5d', t: '5일' },
    { v: '1mo', t: '1개월' },
    { v: '6mo', t: '6개월' },
    { v: '1y', t: '1년' },
  ];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(780px, 100%)',
          background: 'var(--panel-2)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: 18, fontWeight: 600 }}>{item.label}</span>
            <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 8 }}>{item.symbol}</span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--muted)',
              borderRadius: 6,
              padding: '4px 10px',
              cursor: 'pointer',
              fontFamily: 'var(--mono)',
            }}
          >
            닫기 ✕
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, margin: '14px 0' }}>
          {RANGES.map((r) => (
            <button
              key={r.v}
              onClick={() => setRange(r.v)}
              style={{
                background: range === r.v ? 'var(--accent)' : 'transparent',
                color: range === r.v ? '#04130a' : 'var(--muted)',
                border: '1px solid var(--border)',
                borderRadius: 6,
                padding: '4px 10px',
                cursor: 'pointer',
                fontFamily: 'var(--mono)',
                fontSize: 12,
              }}
            >
              {r.t}
            </button>
          ))}
        </div>

        <div style={{ minHeight: 260 }}>
          {state.loading ? (
            <div style={{ color: 'var(--muted)', padding: 24 }}>불러오는 중…</div>
          ) : state.ok ? (
            <Sparkline
              points={state.points}
              digits={item.symbol.endsWith('.KS') ? 0 : 2}
            />
          ) : (
            <div style={{ color: 'var(--amber)', padding: 24 }}>차트 데이터 없음</div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 동기부여 배너 (날짜별 문구, 맨 상단) ────────────────────
function MotivationBanner() {
  // 날짜 계산은 클라이언트에서 (서버/클라 하이드레이션 불일치 방지)
  const [quote, setQuote] = useState('');
  useEffect(() => {
    setQuote(quoteOfToday());
  }, []);

  return (
    <div
      style={{
        background: 'linear-gradient(90deg, rgba(57,211,83,0.10), rgba(57,211,83,0.02))',
        border: '1px solid var(--border)',
        borderLeft: '3px solid var(--accent)',
        borderRadius: 8,
        padding: '10px 14px',
        marginBottom: 20,
        fontSize: 13,
        color: 'var(--text)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        minHeight: 20,
      }}
    >
      <span style={{ color: 'var(--accent)', fontWeight: 600, whiteSpace: 'nowrap' }}>
        ✦ 오늘의 한 마디
      </span>
      <span style={{ color: 'var(--muted)' }}>·</span>
      <span style={{ color: 'var(--text)' }}>{quote || ' '}</span>
    </div>
  );
}

// ── 메인 ────────────────────────────────────────────────────
export default function Page() {
  const [quotes, setQuotes] = useState({});
  const [fetchedAt, setFetchedAt] = useState(null);
  const [status, setStatus] = useState('init'); // init | ok | error
  const [picked, setPicked] = useState(null);
  const timerRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const symbols = ALL.map((x) => x.symbol).join(',');
      const res = await fetch(`/api/quotes?symbols=${encodeURIComponent(symbols)}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('bad response');
      const data = await res.json();
      const map = {};
      for (const q of data.quotes || []) map[q.symbol] = q;
      setQuotes(map);
      setFetchedAt(data.fetchedAt || Date.now());
      setStatus('ok');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
    timerRef.current = setInterval(load, REFRESH_MS);
    return () => clearInterval(timerRef.current);
  }, [load]);

  const okCount = Object.values(quotes).filter((q) => q?.ok).length;

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 20px 60px' }}>
      <MotivationBanner />

      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 20, letterSpacing: '0.04em' }}>
            <span style={{ color: 'var(--accent)' }}>▮</span> 미국 &amp; 한국 주식 터미널
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--muted)' }}>
            야후 파이낸스 공개 API · 키 없음 · 30초 자동 갱신
          </p>
        </div>
        <div style={{ textAlign: 'right', fontSize: 12 }}>
          <div style={{ color: 'var(--muted)' }}>
            마지막 갱신:{' '}
            <span style={{ color: status === 'error' ? 'var(--red)' : 'var(--text)' }}>
              {status === 'init' ? '연결 중…' : fmtTime(fetchedAt)}
            </span>
          </div>
          <div style={{ color: 'var(--muted)', marginTop: 4 }}>
            {status === 'error' ? (
              <span style={{ color: 'var(--red)' }}>● 갱신 실패 (30초 뒤 재시도)</span>
            ) : (
              <span style={{ color: 'var(--green)' }}>● {okCount} / {ALL.length} 종목 수신</span>
            )}
            <button
              onClick={load}
              style={{
                marginLeft: 10,
                background: 'transparent',
                border: '1px solid var(--border)',
                color: 'var(--muted)',
                borderRadius: 6,
                padding: '2px 8px',
                cursor: 'pointer',
                fontFamily: 'var(--mono)',
                fontSize: 11,
              }}
            >
              새로고침
            </button>
          </div>
        </div>
      </header>

      <Section title="주요 지수" items={INDICES} quotes={quotes} clickable onPick={setPicked} />
      <Section title="국내주식" items={KOREAN} quotes={quotes} clickable onPick={setPicked} />
      <Section title="해외주식" items={STOCKS} quotes={quotes} clickable onPick={setPicked} />
      <Section title="환율" items={FX} quotes={quotes} clickable onPick={setPicked} />

      <footer style={{ marginTop: 32, fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
        데이터 출처: Yahoo Finance 공개 엔드포인트(v8 chart). 시세는 거래소/제공처 사정에 따라
        지연될 수 있으며, 못 가져온 값은 “데이터 없음”으로 표시됩니다.
      </footer>

      {picked && <ChartModal item={picked} onClose={() => setPicked(null)} />}
    </main>
  );
}
