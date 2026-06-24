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

// ── 등락 색상 (한국식: 상승=빨강, 하락=파랑) ───────────────────
function trendColor(change) {
  if (typeof change !== 'number') return 'var(--muted)';
  if (change > 0) return 'var(--up)';
  if (change < 0) return 'var(--down)';
  return 'var(--muted)';
}

function arrow(change) {
  if (typeof change !== 'number') return '';
  if (change > 0) return '▲';
  if (change < 0) return '▼';
  return '·';
}

// ── 미니 추이선 (카드 안, 당일 흐름) ────────────────────────
function MiniSparkline({ data, color, uid }) {
  const W = 240;
  const H = 42;
  const P = 4;

  const geo = useMemo(() => {
    if (!Array.isArray(data) || data.length < 2) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = max - min || 1;
    const step = (W - P * 2) / (data.length - 1);
    const coords = data.map((c, i) => [
      P + i * step,
      P + (H - P * 2) * (1 - (c - min) / span),
    ]);
    const line = coords
      .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const area = `${line} L${last[0].toFixed(1)},${H} L${coords[0][0].toFixed(1)},${H} Z`;
    return { line, area, last };
  }, [data]);

  if (!geo) return <div style={{ height: H, marginTop: 12 }} />;

  const gid = `mg-${uid}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      style={{ width: '100%', height: H, marginTop: 12, display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={geo.area} fill={`url(#${gid})`} />
      <path
        d={geo.line}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        style={{ strokeDasharray: 600, animation: 'draw 1s ease-out' }}
      />
      <circle cx={geo.last[0]} cy={geo.last[1]} r="2.6" fill={color}>
        <animate attributeName="r" values="2.6;4.6;2.6" dur="1.8s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="1;0.35;1" dur="1.8s" repeatCount="indefinite" />
      </circle>
    </svg>
  );
}

// ── 종목 카드 ───────────────────────────────────────────────
function Card({ quote, label, onClick, clickable }) {
  const ok = quote?.ok;
  const change = ok ? quote.change : null;
  const color = trendColor(change);
  const digits = ok ? digitsFor(quote.symbol, quote.currency) : 2;
  const unit = ok ? unitFor(quote.currency) : '';
  const uid = (quote?.symbol || '').replace(/[^a-zA-Z0-9]/g, '');

  return (
    <button
      onClick={clickable ? onClick : undefined}
      style={{
        textAlign: 'left',
        background: 'linear-gradient(180deg, var(--panel), var(--panel-2))',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '16px 16px 14px',
        cursor: clickable ? 'pointer' : 'default',
        color: 'var(--text)',
        transition: 'transform .12s ease, border-color .15s ease, box-shadow .15s ease',
        position: 'relative',
        overflow: 'hidden',
        animation: 'fadeUp .4s ease both',
      }}
      onMouseEnter={(e) => {
        if (!clickable) return;
        e.currentTarget.style.transform = 'translateY(-3px)';
        e.currentTarget.style.borderColor = color;
        e.currentTarget.style.boxShadow = '0 14px 34px -16px rgba(0,0,0,0.7)';
      }}
      onMouseLeave={(e) => {
        if (!clickable) return;
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.borderColor = 'var(--border)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      {/* 방향 표시 상단 라인 */}
      <span
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          height: 3,
          width: '100%',
          background: ok && change ? color : 'transparent',
          opacity: 0.7,
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{label}</span>
        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{quote?.symbol}</span>
      </div>

      <div
        className="tnum"
        style={{ marginTop: 10, fontSize: 23, fontWeight: 700, letterSpacing: '-0.02em' }}
      >
        {ok ? (
          <>
            <span style={{ fontSize: 15, color: 'var(--muted)', fontWeight: 600, marginRight: 1 }}>
              {unit}
            </span>
            {fmtPrice(quote.price, digits)}
          </>
        ) : (
          <span style={{ color: 'var(--warn)' }}>데이터 없음</span>
        )}
      </div>

      <div className="tnum" style={{ marginTop: 5, fontSize: 13, color, minHeight: 18, fontWeight: 600 }}>
        {ok && change != null ? (
          <>
            {arrow(change)} {fmtSigned(change, digits)}{' '}
            {quote.changePercent != null && <span>({fmtSigned(quote.changePercent)}%)</span>}
          </>
        ) : (
          <span style={{ color: 'var(--muted)' }}>등락 데이터 없음</span>
        )}
      </div>

      <MiniSparkline data={ok ? quote.spark : null} color={color} uid={uid} />
    </button>
  );
}

// ── 섹션 ────────────────────────────────────────────────────
function Section({ title, items, quotes, onPick, clickable }) {
  return (
    <section style={{ marginBottom: 30 }}>
      <h2
        style={{
          fontSize: 12,
          letterSpacing: '0.14em',
          color: 'var(--muted)',
          margin: '0 0 14px',
          paddingBottom: 8,
          borderBottom: '1px solid var(--border-soft)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span style={{ width: 6, height: 6, borderRadius: 2, background: 'var(--accent)' }} />
        {title}
      </h2>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 14,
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

// ── SVG 상세 차트 (모달) ─────────────────────────────────────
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
    return <div style={{ color: 'var(--warn)', padding: 24 }}>차트 데이터 없음</div>;
  }

  // 상승=빨강, 하락=파랑
  const up = path.last >= path.first;
  const stroke = up ? 'var(--up)' : 'var(--down)';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }}>
      <defs>
        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.25" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path.area} fill="url(#fill)" />
      <path
        d={path.line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
        style={{ strokeDasharray: 4000, animation: 'draw 1.1s ease-out' }}
      />
      <text x={PAD} y={16} fill="var(--muted)" fontSize="11" style={{ fontVariantNumeric: 'tabular-nums' }}>
        최고 {fmtPrice(path.max, digits)}
      </text>
      <text x={PAD} y={H - 6} fill="var(--muted)" fontSize="11" style={{ fontVariantNumeric: 'tabular-nums' }}>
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
        background: 'rgba(0,0,0,0.66)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: 16,
        animation: 'fadeUp .2s ease both',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(780px, 100%)',
          background: 'var(--panel-2)',
          border: '1px solid var(--border)',
          borderRadius: 16,
          padding: 22,
          boxShadow: '0 30px 80px -30px rgba(0,0,0,0.8)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: 18, fontWeight: 700 }}>{item.label}</span>
            <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 8 }}>{item.symbol}</span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid var(--border)',
              color: 'var(--muted)',
              borderRadius: 8,
              padding: '5px 11px',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            닫기 ✕
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, margin: '16px 0' }}>
          {RANGES.map((r) => (
            <button
              key={r.v}
              onClick={() => setRange(r.v)}
              style={{
                background: range === r.v ? 'var(--accent)' : 'transparent',
                color: range === r.v ? '#062019' : 'var(--muted)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '5px 12px',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: 12,
                fontWeight: 600,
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
            <Sparkline points={state.points} digits={item.symbol.endsWith('.KS') ? 0 : 2} />
          ) : (
            <div style={{ color: 'var(--warn)', padding: 24 }}>차트 데이터 없음</div>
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
        background: 'linear-gradient(90deg, rgba(94,234,212,0.10), rgba(94,234,212,0.01))',
        border: '1px solid var(--border)',
        borderLeft: '3px solid var(--accent)',
        borderRadius: 10,
        padding: '11px 15px',
        marginBottom: 22,
        fontSize: 13.5,
        color: 'var(--text)',
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        minHeight: 20,
      }}
    >
      <span style={{ color: 'var(--accent)', fontWeight: 700, whiteSpace: 'nowrap' }}>
        ✦ 오늘의 한 마디
      </span>
      <span style={{ color: 'var(--muted)' }}>·</span>
      <span style={{ color: 'var(--text)' }}>{quote || ' '}</span>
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
    <main style={{ maxWidth: 1140, margin: '0 auto', padding: '30px 20px 64px' }}>
      <MotivationBanner />

      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          marginBottom: 26,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '-0.01em' }}>
            <span style={{ color: 'var(--accent)' }}>▮</span> 미국 &amp; 한국 주식 터미널
          </h1>
          <p style={{ margin: '7px 0 0', fontSize: 12.5, color: 'var(--muted)' }}>
            야후 파이낸스 공개 API · 키 없음 · 30초 자동 갱신
            <span style={{ margin: '0 8px', opacity: 0.5 }}>|</span>
            <span style={{ color: 'var(--up)', fontWeight: 700 }}>▲ 상승</span>
            <span style={{ margin: '0 4px', opacity: 0.5 }}>/</span>
            <span style={{ color: 'var(--down)', fontWeight: 700 }}>▼ 하락</span>
          </p>
        </div>
        <div style={{ textAlign: 'right', fontSize: 12 }}>
          <div style={{ color: 'var(--muted)' }}>
            마지막 갱신:{' '}
            <span className="tnum" style={{ color: status === 'error' ? 'var(--warn)' : 'var(--text)' }}>
              {status === 'init' ? '연결 중…' : fmtTime(fetchedAt)}
            </span>
          </div>
          <div style={{ color: 'var(--muted)', marginTop: 5 }}>
            {status === 'error' ? (
              <span style={{ color: 'var(--warn)' }}>● 갱신 실패 (30초 뒤 재시도)</span>
            ) : (
              <span style={{ color: 'var(--accent)' }}>
                ● {okCount} / {ALL.length} 종목 수신
              </span>
            )}
            <button
              onClick={load}
              style={{
                marginLeft: 10,
                background: 'transparent',
                border: '1px solid var(--border)',
                color: 'var(--muted)',
                borderRadius: 7,
                padding: '3px 9px',
                cursor: 'pointer',
                fontFamily: 'inherit',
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

      <footer style={{ marginTop: 34, fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
        데이터 출처: Yahoo Finance 공개 엔드포인트(v8 chart). 시세는 거래소/제공처 사정에 따라
        지연될 수 있으며, 못 가져온 값은 “데이터 없음”으로 표시됩니다. 카드 안 추이선은 당일 흐름입니다.
      </footer>

      {picked && <ChartModal item={picked} onClose={() => setPicked(null)} />}
    </main>
  );
}
