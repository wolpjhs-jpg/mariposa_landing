'use client';

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  ACCOUNT,
  CAMPAIGNS,
  DAILY,
  ROAS_COMPONENTS,
  ROAS_LABEL,
  computeKpis,
  campaignRoas,
  campaignConversionValue,
  analyze,
  formatMoney,
  formatNumber,
  formatPercent,
  formatRoas,
  type CampaignRow,
} from '@/src/lib/data';

// ── 테마 토큰 (class 기반 다크모드: 부모에 .dark 있으면 dark: 변형 활성) ──
const SPEND_COLOR = '#4a90ff'; // 지출 (파랑)
const CLICK_COLOR = '#f6465d'; // 클릭 (빨강)

type SortKey = 'name' | 'spend' | 'clicks' | 'ctr' | 'conversionValue' | 'roas';
type SortDir = 'asc' | 'desc';

export default function AdsDashboard() {
  const [dark, setDark] = useState(true);

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen w-full bg-[#f5f6f8] text-[#11151c] transition-colors dark:bg-[#0a0c11] dark:text-[#eef1f6] font-sans">
        <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
          <Header dark={dark} onToggle={() => setDark((v) => !v)} />
          <KpiSection />
          <RoasBreakdownSection />
          <ChartSection />
          <CampaignTableSection />
          <AnalysisSection />
          <Footer />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
function Header({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  return (
    <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-xs font-semibold text-[#5b6573] dark:border-white/10 dark:bg-white/5">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" style={{ boxShadow: '0 0 8px #5eead4' }} />
          Meta Ads · 실데이터
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{ACCOUNT.name}</h1>
        <p className="mt-1 text-sm text-[#5b6573] dark:text-[#8a93a3]">
          계정 ID {ACCOUNT.id} · {ACCOUNT.business} · 통화 {ACCOUNT.currency}(₩) ·{' '}
          {ACCOUNT.dateStart} ~ {ACCOUNT.dateStop} (전체 기간)
        </p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className="rounded-full border border-black/10 bg-black/[0.03] px-4 py-2 text-sm font-semibold transition hover:bg-black/[0.07] dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
      >
        {dark ? '☾ 다크' : '☀ 라이트'}
      </button>
    </header>
  );
}

// ── 1. KPI 카드 ──────────────────────────────────────────────────────────────
function KpiSection() {
  const kpi = useMemo(() => computeKpis(), []);
  const cards = [
    { label: '총 지출', value: formatMoney(kpi.spend), sub: ACCOUNT.currency },
    { label: '노출', value: formatNumber(kpi.impressions), sub: 'impressions' },
    { label: '클릭', value: formatNumber(kpi.clicks), sub: 'clicks' },
    { label: 'CTR', value: formatPercent(kpi.ctr), sub: '클릭/노출' },
    { label: 'CPC', value: formatMoney(kpi.cpc), sub: '클릭당 비용' },
    { label: 'ROAS', value: formatRoas(kpi.roas), sub: '장바구니+결제시작 ÷ 지출' },
  ];
  return (
    <section className="mb-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((c) => {
        const isMissing = c.value === '미집계';
        return (
          <div
            key={c.label}
            className="rounded-2xl border border-black/[0.07] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#14181f]"
          >
            <div className="text-xs font-medium text-[#5b6573] dark:text-[#8a93a3]">{c.label}</div>
            <div
              className={
                'mt-2 text-xl font-extrabold tabular-nums tracking-tight sm:text-2xl ' +
                (isMissing ? 'text-warn' : '')
              }
            >
              {c.value}
            </div>
            <div className="mt-1 text-[11px] text-[#9aa3b2] dark:text-[#6b7280]">{c.sub}</div>
          </div>
        );
      })}
    </section>
  );
}

// ── 1-b. ROAS 산출 내역 (장바구니 담기 + 결제 시작 + 구매) ──────────────────────
function RoasBreakdownSection() {
  const kpi = useMemo(() => computeKpis(), []);
  const conv = kpi.conversion;
  const availLabel = conv.available.map((k) => ROAS_LABEL[k]).join(' + ');

  return (
    <section className="mb-9 rounded-2xl border border-black/[0.07] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14181f]">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold">ROAS 산출 내역</h2>
        <span className="text-xs text-[#5b6573] dark:text-[#8a93a3]">
          ROAS = ({availLabel}) 전환값 ÷ 지출
        </span>
      </div>

      {/* 전환 3종 */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ROAS_COMPONENTS.map((key) => {
          const m = conv.byComponent[key];
          const missing = m.value === null;
          return (
            <div
              key={key}
              className={
                'rounded-xl border p-3.5 ' +
                (missing
                  ? 'border-warn/30 bg-warn/[0.06]'
                  : 'border-accent/30 bg-accent/[0.05]')
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{ROAS_LABEL[key]}</span>
                <span
                  className={
                    'rounded-full px-2 py-0.5 text-[11px] font-bold ' +
                    (missing ? 'bg-warn/15 text-warn' : 'bg-accent/15 text-[#0f766e] dark:text-accent')
                  }
                >
                  {missing ? '미집계' : 'ROAS 반영'}
                </span>
              </div>
              <div className={'mt-1.5 text-lg font-extrabold tabular-nums ' + (missing ? 'text-warn' : '')}>
                {formatMoney(m.value)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#9aa3b2] dark:text-[#6b7280]">
                {m.count !== null ? `${formatNumber(m.count)}건 · ` : ''}
                {missing ? '메타 "Not available"' : '메타/Ads Manager 실측값'}
              </div>
            </div>
          );
        })}
      </div>

      {/* 합계 → ROAS */}
      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-black/[0.07] pt-4 text-sm dark:border-white/[0.07]">
        <span className="text-[#5b6573] dark:text-[#8a93a3]">전환값 합 ({availLabel})</span>
        <span className="font-bold tabular-nums">{formatMoney(kpi.conversionValue)}</span>
        <span className="text-[#9aa3b2]">÷ 지출</span>
        <span className="font-bold tabular-nums">{formatMoney(kpi.spend)}</span>
        <span className="text-[#9aa3b2]">=</span>
        <span className="rounded-lg bg-accent/15 px-2.5 py-1 text-base font-extrabold text-[#0f766e] dark:text-accent">
          ROAS {formatRoas(kpi.roas)}
        </span>
      </div>

      {conv.missing.length > 0 && (
        <p className="mt-2.5 text-xs leading-relaxed text-[#9aa3b2] dark:text-[#6b7280]">
          ※ ROAS는 금액이 집계된 <b>{availLabel}</b> 전환값만 합산합니다.{' '}
          <span className="text-warn font-medium">{conv.missing.map((k) => ROAS_LABEL[k]).join('·')}</span> 금액은 메타가
          제공하지 않아(추측 없이 미집계) 제외했습니다 — 구매 전환값이 잡히면 더해질수록 ROAS는 올라갑니다.
        </p>
      )}
    </section>
  );
}

// ── 2. 일자별 지출·클릭 추이 차트 ────────────────────────────────────────────
function ChartSection() {
  const data = useMemo(
    () =>
      DAILY.map((d) => ({
        date: d.date.slice(5), // MM-DD
        지출: d.spend,
        클릭: d.clicks,
      })),
    []
  );

  return (
    <section className="mb-9 rounded-2xl border border-black/[0.07] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14181f]">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold">일자별 지출 · 클릭 추이</h2>
        <div className="flex items-center gap-4 text-xs text-[#5b6573] dark:text-[#8a93a3]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: SPEND_COLOR }} /> 지출(₩)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: CLICK_COLOR }} /> 클릭
          </span>
        </div>
      </div>
      <div className="h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,138,158,0.18)" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#8a93a3' }} axisLine={false} tickLine={false} />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 11, fill: '#8a93a3' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) => '₩' + (v / 1000).toLocaleString('ko-KR') + 'k'}
              width={56}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11, fill: '#8a93a3' }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              contentStyle={{
                background: '#181d26',
                border: '1px solid #232a36',
                borderRadius: 12,
                color: '#eef1f6',
                fontSize: 13,
              }}
              formatter={(value, name) => {
                const n = Number(value);
                return name === '지출'
                  ? ['₩' + n.toLocaleString('ko-KR'), '지출']
                  : [n.toLocaleString('ko-KR'), '클릭'];
              }}
              labelFormatter={(l) => `2026-${l}`}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar yAxisId="left" dataKey="지출" fill={SPEND_COLOR} radius={[5, 5, 0, 0]} maxBarSize={46} />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="클릭"
              stroke={CLICK_COLOR}
              strokeWidth={2.5}
              dot={{ r: 3, fill: CLICK_COLOR }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

// ── 3. 캠페인별 표 (정렬) ────────────────────────────────────────────────────
function CampaignTableSection() {
  const [sortKey, setSortKey] = useState<SortKey>('spend');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const rows = useMemo(() => {
    const arr = [...CAMPAIGNS];
    arr.sort((a, b) => {
      const av = sortVal(a, sortKey);
      const bv = sortVal(b, sortKey);
      // null(미집계)은 항상 뒤로
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return arr;
  }, [sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 'asc' : 'desc');
    }
  }

  const cols: { key: SortKey; label: string; align: 'left' | 'right' }[] = [
    { key: 'name', label: '캠페인', align: 'left' },
    { key: 'spend', label: '지출', align: 'right' },
    { key: 'clicks', label: '클릭', align: 'right' },
    { key: 'ctr', label: 'CTR', align: 'right' },
    { key: 'conversionValue', label: '전환값', align: 'right' },
    { key: 'roas', label: 'ROAS', align: 'right' },
  ];

  return (
    <section className="mb-9 rounded-2xl border border-black/[0.07] bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-[#14181f]">
      <h2 className="mb-4 text-base font-bold">캠페인별 성과 ({CAMPAIGNS.length}개)</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-black/10 dark:border-white/10">
              {cols.map((c) => (
                <th
                  key={c.key}
                  className={
                    'cursor-pointer select-none whitespace-nowrap px-3 py-2.5 font-semibold text-[#5b6573] transition hover:text-[#11151c] dark:text-[#8a93a3] dark:hover:text-white ' +
                    (c.align === 'right' ? 'text-right' : 'text-left')
                  }
                  onClick={() => toggleSort(c.key)}
                >
                  {c.label}
                  <span className="ml-1 text-accent">
                    {sortKey === c.key ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr
                key={c.id}
                className="border-b border-black/[0.06] last:border-0 hover:bg-black/[0.02] dark:border-white/[0.06] dark:hover:bg-white/[0.03]"
              >
                <td className="px-3 py-3 font-medium">{c.name}</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatMoney(c.spend)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatNumber(c.clicks)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatPercent(c.ctr)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatMoney(campaignConversionValue(c))}</td>
                <td
                  className={
                    'px-3 py-3 text-right font-semibold tabular-nums ' +
                    (campaignRoas(c) === null ? 'text-warn' : 'text-[#0f766e] dark:text-accent')
                  }
                >
                  {formatRoas(campaignRoas(c))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-[#9aa3b2] dark:text-[#6b7280]">
        헤더를 클릭하면 정렬됩니다. <b>전환값·ROAS</b>는 장바구니 담기 + 결제 시작 전환값 합 기준이며, 구매 전환값은{' '}
        <span className="text-warn">미집계</span>로 제외했습니다.
      </p>
    </section>
  );
}

function sortVal(c: CampaignRow, key: SortKey): string | number | null {
  switch (key) {
    case 'name':
      return c.name;
    case 'spend':
      return c.spend;
    case 'clicks':
      return c.clicks;
    case 'ctr':
      return c.ctr;
    case 'conversionValue':
      return campaignConversionValue(c);
    case 'roas':
      return campaignRoas(c);
  }
}

// ── 4. AI 분석 ───────────────────────────────────────────────────────────────
function AnalysisSection() {
  const a = useMemo(() => analyze(), []);
  return (
    <section className="mb-9 rounded-2xl border border-accent/30 bg-accent/[0.06] p-5 shadow-sm dark:bg-accent/[0.05]">
      <div className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-[#0f766e] dark:text-accent">
        <span>✦</span> AI 분석 <span className="font-normal text-[#5b6573] dark:text-[#8a93a3]">(데이터 자동 계산)</span>
      </div>

      {/* 핵심 진단 */}
      <p className="mb-5 text-[15px] font-semibold leading-relaxed">{a.headline}</p>

      {/* 추천 액션 */}
      <div className="mb-5">
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#5b6573] dark:text-[#8a93a3]">
          추천 액션
        </div>
        <ol className="space-y-2.5">
          {a.actions.map((act, i) => (
            <li
              key={i}
              className="rounded-xl border border-black/[0.07] bg-white/70 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]"
            >
              <div className="font-semibold">
                <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent/20 text-xs font-bold text-[#0f766e] dark:text-accent">
                  {i + 1}
                </span>
                {act.title}
              </div>
              <div className="mt-1.5 pl-7 text-sm text-[#3f4855] dark:text-[#b6bdc9]">
                <span className="font-medium text-[#5b6573] dark:text-[#8a93a3]">이유 ·</span> {act.reason}
              </div>
              <div className="mt-1 pl-7 text-sm text-[#3f4855] dark:text-[#b6bdc9]">
                <span className="font-medium text-[#5b6573] dark:text-[#8a93a3]">근거 ·</span> {act.evidence}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* 효율 상위/하위 */}
      {a.best && a.worst && (
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#5b6573] dark:text-[#8a93a3]">
            효율 {a.byDay ? '상위/하위 일자' : '상위/하위 캠페인'}{' '}
            <span className="font-normal normal-case">{a.byDay ? '(캠페인 1개 → 일자 단위 CPC 비교)' : ''}</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <EffCard tone="best" label={a.byDay ? '최고 효율 일자' : '최고 효율'} item={a.best} />
            <EffCard tone="worst" label={a.byDay ? '최저 효율 일자' : '최저 효율'} item={a.worst} />
          </div>
        </div>
      )}
    </section>
  );
}

function EffCard({
  tone,
  label,
  item,
}: {
  tone: 'best' | 'worst';
  label: string;
  item: { name: string; cpc: number | null; ctr: number | null; spend: number };
}) {
  const ring = tone === 'best' ? 'border-down/40' : 'border-up/40';
  return (
    <div className={'rounded-xl border bg-white/70 p-3.5 dark:bg-white/[0.03] ' + ring}>
      <div className="flex items-center justify-between">
        <span className={'text-xs font-bold ' + (tone === 'best' ? 'text-down' : 'text-up')}>{label}</span>
        <span className="text-sm font-bold">{item.name}</span>
      </div>
      <div className="mt-2 flex gap-5 text-sm tabular-nums">
        <span>
          <span className="text-[#5b6573] dark:text-[#8a93a3]">CPC </span>
          {formatMoney(item.cpc)}
        </span>
        <span>
          <span className="text-[#5b6573] dark:text-[#8a93a3]">CTR </span>
          {formatPercent(item.ctr)}
        </span>
        <span>
          <span className="text-[#5b6573] dark:text-[#8a93a3]">지출 </span>
          {formatMoney(item.spend)}
        </span>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-black/[0.07] pt-5 text-xs text-[#9aa3b2] dark:border-white/[0.07] dark:text-[#6b7280]">
      데이터 출처: Meta Ads API (ads_get_ad_entities, date_preset=maximum) · 통화 {ACCOUNT.currency}(₩). ROAS = (장바구니
      담기 + 결제 시작) 전환값 ÷ 지출. 메타가 제공하지 않은 값(구매 전환값)은 <span className="text-warn">미집계</span>로
      표기하며 추측하지 않습니다.
    </footer>
  );
}
