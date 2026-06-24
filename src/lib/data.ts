// =============================================================================
//  Meta Ads 실데이터 (폴백 상수)
//  - 계정: 10_슈가놉_강미선 (ID 2479603099134351)
//  - 출처: Meta Ads MCP `ads_get_ad_entities` 로 직접 조회 (date_preset=maximum)
//  - 집계 구간: 2026-06-15 ~ 2026-06-24 (전체 기간)
//  - 금액은 ₩/콤마 제거 후 "숫자만" 저장. 통화는 KRW.
//  - ROAS는 사용자 확인 실측값(장바구니 담기 + 결제 시작 전환값) ÷ 총 지출.
//  - 메타가 주지 않은 값(예: 구매 전환값)은 추측하지 않고 null(미집계).
//  ※ DB 없이도 화면이 뜨도록 이 파일의 상수만으로 대시보드가 렌더된다.
// =============================================================================

export const CURRENCY = 'KRW' as const;

export const ACCOUNT = {
  id: '2479603099134351',
  name: '10_슈가놉_강미선',
  business: 'Artience',
  currency: CURRENCY,
  // 메타가 반환한 데이터의 실제 집계 구간 (maximum)
  dateStart: '2026-06-15',
  dateStop: '2026-06-24',
  datePreset: 'maximum',
} as const;

/** 전환 1종의 건수/금액. 메타가 안 준 값은 null(미집계) — 추측 금지. */
export type ConvMetric = {
  count: number | null;
  value: number | null; // KRW, 숫자만
};

export type CampaignRow = {
  id: string;
  name: string;
  spend: number; // KRW, 숫자만
  impressions: number;
  clicks: number;
  ctr: number; // % (메타 반환값)
  cpc: number; // KRW, 숫자만
  /**
   * ROAS 산출용 퍼널 전환값(장바구니 담기 / 결제 시작 / 구매).
   * ROAS = (세 전환 금액 중 "메타가 준 값"의 합) ÷ 지출.
   * 메타가 "Not available"/필드 없음으로 안 준 값은 null(미집계)로 두고 합산에서 제외.
   */
  conv: {
    addToCart: ConvMetric;
    initiateCheckout: ConvMetric;
    purchase: ConvMetric;
  };
};

// ROAS 구성 전환 (장바구니 담기 → 결제 시작 → 구매)
export const ROAS_COMPONENTS = ['addToCart', 'initiateCheckout', 'purchase'] as const;
export type RoasComponentKey = (typeof ROAS_COMPONENTS)[number];
export const ROAS_LABEL: Record<RoasComponentKey, string> = {
  addToCart: '장바구니 담기',
  initiateCheckout: '결제 시작',
  purchase: '구매',
};

export type DailyRow = {
  date: string; // YYYY-MM-DD
  spend: number; // KRW
  impressions: number;
  clicks: number;
};

// ── 캠페인별 (level="campaign", date_preset=maximum) ───────────────────────
//  ads_get_ad_entities → 지출이 발생한 캠페인은 1개.
//  amount_spent "₩318,066 KRW" → 318066 / cpc "₩374 KRW" → 374 / ctr "7.38%" → 7.38
//
//  [전환값 — 사용자 확인 실측 (Ads Manager 표시값)]
//   - 장바구니 담기(add to cart): 376건 / ₩2,897,030  (result_values fb_pixel_add_to_cart)
//   - 결제 시작(initiate checkout): ₩642,440          (사용자 확인값)
//   - 구매(purchase): 금액 미제공(purchase_roas "Not available") → null(미집계)
//  ROAS = (장바구니 담기 + 결제 시작) 전환값 ÷ 총 지출. 구매값은 추측 없이 미집계로 제외.
export const CAMPAIGNS: CampaignRow[] = [
  {
    id: '120246510912440474',
    name: 'SugarNope_Meta_Social_2026',
    spend: 318066,
    impressions: 11519,
    clicks: 850,
    ctr: 7.38,
    cpc: 374,
    conv: {
      addToCart: { count: 376, value: 2897030 }, // 실측
      initiateCheckout: { count: null, value: 642440 }, // 실측(사용자 확인값)
      purchase: { count: null, value: null }, // 미집계 ("Not available")
    },
  },
];

// ── 일자별 (level="account", time_increment=1, date_preset=maximum) ─────────
//  메타는 실제 노출이 있었던 날짜만 반환 (6일). 없는 날은 추측하지 않음.
//  일자별 합계 = 캠페인 합계와 정확히 일치 (지출 318,066 / 노출 11,519 / 클릭 850).
export const DAILY: DailyRow[] = [
  { date: '2026-06-19', spend: 1608, impressions: 46, clicks: 7 },
  { date: '2026-06-20', spend: 59407, impressions: 1540, clicks: 100 },
  { date: '2026-06-21', spend: 59680, impressions: 1996, clicks: 135 },
  { date: '2026-06-22', spend: 62034, impressions: 2144, clicks: 199 },
  { date: '2026-06-23', spend: 135115, impressions: 5778, clicks: 405 },
  { date: '2026-06-24', spend: 222, impressions: 15, clicks: 4 },
];

// =============================================================================
//  파생 지표 / KPI / ROAS
// =============================================================================

export type ConvStage = {
  count: number | null;
  value: number | null; // KRW
};

/** 전환값 합산 결과. ROAS = (집계된 전환값 합) ÷ 지출. */
export type ConversionSummary = {
  byComponent: Record<RoasComponentKey, ConvStage>;
  /** 집계된(값이 있는) 전환값의 총합 (없으면 null) */
  totalValue: number | null;
  available: RoasComponentKey[]; // 메타/사용자 확인값이 있는 전환
  missing: RoasComponentKey[]; // 금액 미집계 전환
};

/** 장바구니+결제시작+구매 전환값 요약 (값 없는 단계는 추측 없이 합산 제외). */
export function conversionSummary(campaigns: CampaignRow[] = CAMPAIGNS): ConversionSummary {
  const byComponent = {} as Record<RoasComponentKey, ConvStage>;
  const available: RoasComponentKey[] = [];
  const missing: RoasComponentKey[] = [];

  for (const key of ROAS_COMPONENTS) {
    const values = campaigns.map((c) => c.conv[key].value).filter((v): v is number => v !== null);
    const counts = campaigns.map((c) => c.conv[key].count).filter((v): v is number => v !== null);
    if (values.length > 0) {
      byComponent[key] = { count: counts.length ? sum(counts) : null, value: sum(values) };
      available.push(key);
    } else {
      byComponent[key] = { count: counts.length ? sum(counts) : null, value: null };
      missing.push(key);
    }
  }

  const availValues = available.map((k) => byComponent[k].value as number);
  const totalValue = availValues.length > 0 ? sum(availValues) : null;
  return { byComponent, totalValue, available, missing };
}

export type Kpis = {
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number | null; // %
  cpc: number | null; // KRW
  /** ROAS = (집계된 전환값 합) ÷ 지출. 집계분 없으면 null. */
  roas: number | null;
  /** ROAS 산출에 쓴 전환값 합 (KRW) */
  conversionValue: number | null;
  conversion: ConversionSummary;
};

export function computeKpis(campaigns: CampaignRow[] = CAMPAIGNS): Kpis {
  const spend = sum(campaigns.map((c) => c.spend));
  const impressions = sum(campaigns.map((c) => c.impressions));
  const clicks = sum(campaigns.map((c) => c.clicks));

  // 추측 금지: 노출/클릭이 0이면 비율 지표는 null(미집계) 처리
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : null;
  const cpc = clicks > 0 ? spend / clicks : null;

  const conversion = conversionSummary(campaigns);
  const conversionValue = conversion.totalValue;
  const roas = conversionValue !== null && spend > 0 ? conversionValue / spend : null;

  return { spend, impressions, clicks, ctr, cpc, roas, conversionValue, conversion };
}

/** 한 캠페인의 ROAS ((집계된 전환값 합) ÷ 지출). */
export function campaignRoas(c: CampaignRow): number | null {
  const s = conversionSummary([c]);
  return s.totalValue !== null && c.spend > 0 ? s.totalValue / c.spend : null;
}

export function campaignConversionValue(c: CampaignRow): number | null {
  return conversionSummary([c]).totalValue;
}

// =============================================================================
//  포매터 (통화 표기 일관: KRW=₩, USD=$)
// =============================================================================

const CURRENCY_SYMBOL: Record<string, string> = { KRW: '₩', USD: '$' };

export function currencySymbol(cur: string = CURRENCY): string {
  return CURRENCY_SYMBOL[cur] ?? '';
}

/** 통화 표기. 값이 null이면 "미집계". KRW는 정수, USD는 소수 2자리. */
export function formatMoney(value: number | null, cur: string = CURRENCY): string {
  if (value === null || Number.isNaN(value)) return '미집계';
  const sym = currencySymbol(cur);
  const digits = cur === 'KRW' ? 0 : 2;
  return sym + value.toLocaleString('ko-KR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatNumber(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '미집계';
  return value.toLocaleString('ko-KR');
}

export function formatPercent(value: number | null, digits = 2): string {
  if (value === null || Number.isNaN(value)) return '미집계';
  return value.toFixed(digits) + '%';
}

export function formatRoas(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '미집계';
  return value.toFixed(2) + 'x';
}

// =============================================================================
//  AI 분석 — "메타가 준 숫자"에서만 자동 계산 (추측/환각 없음)
// =============================================================================

export type ActionItem = {
  title: string;
  reason: string; // 이유
  evidence: string; // 근거(실수치)
};

export type CampaignEfficiency = {
  name: string;
  cpc: number | null;
  ctr: number | null;
  spend: number;
};

export type Analysis = {
  headline: string; // 핵심 진단 한 줄
  actions: ActionItem[]; // 추천 액션 2~4개
  best: CampaignEfficiency | null; // 효율 상위
  worst: CampaignEfficiency | null; // 효율 하위
  /** 캠페인이 1개뿐이라 일자 단위로 효율 비교했는지 여부 */
  byDay: boolean;
};

const won = (v: number) => '₩' + Math.round(v).toLocaleString('ko-KR');

export function analyze(
  campaigns: CampaignRow[] = CAMPAIGNS,
  daily: DailyRow[] = DAILY
): Analysis {
  const kpi = computeKpis(campaigns);
  const actions: ActionItem[] = [];

  // ── 효율 상위/하위 ────────────────────────────────────────────────────
  // 캠페인이 2개 이상이면 캠페인끼리, 1개뿐이면 "일자"를 단위로 효율(CPC) 비교
  let best: CampaignEfficiency | null = null;
  let worst: CampaignEfficiency | null = null;
  let byDay = false;

  if (campaigns.length >= 2) {
    const ranked = campaigns
      .map((c) => ({
        name: c.name,
        cpc: c.clicks > 0 ? c.spend / c.clicks : null,
        ctr: c.impressions > 0 ? (c.clicks / c.impressions) * 100 : null,
        spend: c.spend,
      }))
      .filter((c) => c.cpc !== null)
      .sort((a, b) => (a.cpc as number) - (b.cpc as number));
    best = ranked[0] ?? null;
    worst = ranked[ranked.length - 1] ?? null;
  } else if (daily.length >= 2) {
    byDay = true;
    const ranked = daily
      .map((d) => ({
        name: d.date,
        cpc: d.clicks > 0 ? d.spend / d.clicks : null,
        ctr: d.impressions > 0 ? (d.clicks / d.impressions) * 100 : null,
        spend: d.spend,
      }))
      .filter((d) => d.cpc !== null)
      .sort((a, b) => (a.cpc as number) - (b.cpc as number));
    best = ranked[0] ?? null;
    worst = ranked[ranked.length - 1] ?? null;
  }

  // ── 핵심 진단 한 줄 ───────────────────────────────────────────────────
  const parts: string[] = [];
  parts.push(
    `최근 ${daily.length}일간 ${won(kpi.spend)} 집행, 클릭 ${formatNumber(
      kpi.clicks
    )}회 (CTR ${formatPercent(kpi.ctr)})`
  );

  // 지출 추세 (마지막 날 vs 직전 날)
  let trend: 'up' | 'down' | 'flat' = 'flat';
  if (daily.length >= 2) {
    const last = daily[daily.length - 1].spend;
    const prev = daily[daily.length - 2].spend;
    if (prev > 0) {
      const ratio = last / prev;
      if (ratio >= 1.15) trend = 'up';
      else if (ratio <= 0.85) trend = 'down';
    }
  }
  if (trend === 'up') parts.push('지출이 급증하는 스케일업 국면');
  else if (trend === 'down') parts.push('지출이 감소하는 국면');

  // ROAS = (집계된 전환값 합: 장바구니 담기 + 결제 시작) ÷ 지출
  const conv = kpi.conversion;
  const availLabel = conv.available.map((k) => ROAS_LABEL[k]).join('+');
  const missLabel = conv.missing.map((k) => ROAS_LABEL[k]).join('·');
  if (kpi.roas !== null) {
    parts.push(
      `${availLabel} 기준 ROAS ${kpi.roas.toFixed(2)}x` +
        (conv.missing.length ? ` (${missLabel} 금액은 미집계)` : '')
    );
  } else {
    parts.push('전환값이 없어 ROAS 산출 불가');
  }
  const headline = parts.join(' — ') + '.';

  // ── 추천 액션 ─────────────────────────────────────────────────────────
  // 1) ROAS 평가 + 미집계 보완
  if (kpi.roas !== null) {
    actions.push({
      title:
        kpi.roas >= 3
          ? 'ROAS가 손익분기를 크게 웃돕니다 — 단계적 증액을 검토하세요'
          : 'ROAS 흐름을 보며 예산을 조정하세요',
      reason:
        kpi.roas >= 3
          ? '집계된 전환값 기준 ROAS가 손익분기(1x)를 크게 상회해 증액 여력이 있습니다. 학습 안정성을 위해 한 번에 크게 올리기보다 단계적으로 늘리세요.'
          : '전환값 대비 지출 효율을 보며 예산을 조정하세요.',
      evidence: `ROAS ${kpi.roas.toFixed(2)}x = 전환값 ${won(conv.totalValue as number)} ÷ 지출 ${won(kpi.spend)}.`,
    });
  } else {
    actions.push({
      title: '구매 전환 추적(Pixel/전환 API)부터 연결하세요',
      reason:
        'CTR·CPC만으로는 광고비가 매출로 이어지는지 알 수 없어, 스케일업이 이익인지 손실인지 판단 불가합니다.',
      evidence: `전환값 전부 미집계 (메타 "Not available"). 집행액 ${won(kpi.spend)}의 ROI가 측정되지 않는 상태.`,
    });
  }

  // 2) 미집계 전환값(구매)이 있으면 추적 보완 권고
  if (conv.missing.length > 0) {
    actions.push({
      title: `${missLabel} 전환값을 추적 연결하면 ROAS가 더 정확해집니다`,
      reason:
        '현재 ROAS는 금액이 집계된 전환(장바구니 담기·결제 시작)만 합산합니다. 구매 전환값까지 잡히면 실제 매출 기준 ROAS를 볼 수 있습니다.',
      evidence: `${missLabel} 금액 = 미집계(메타 "Not available"). Purchase 이벤트에 value/currency 파라미터 필요.`,
    });
  }

  // 2) CTR 평가 (업종 무관 일반 기준 1~2% 대비)
  if (kpi.ctr !== null) {
    if (kpi.ctr >= 3) {
      actions.push({
        title: '높은 CTR을 살려 노출(예산)을 단계적으로 확대하세요',
        reason:
          'CTR이 일반적 벤치마크(약 1~2%)를 크게 웃돌아 크리에이티브·타겟 적합도가 높습니다. 전환 추적 연결 후 증액이 안전합니다.',
        evidence: `CTR ${formatPercent(kpi.ctr)} (클릭 ${formatNumber(
          kpi.clicks
        )} / 노출 ${formatNumber(kpi.impressions)}).`,
      });
    } else if (kpi.ctr < 1) {
      actions.push({
        title: '낮은 CTR — 크리에이티브/후킹을 교체 테스트하세요',
        reason: 'CTR이 낮아 노출 대비 클릭 효율이 떨어집니다. 소재 A/B 테스트가 필요합니다.',
        evidence: `CTR ${formatPercent(kpi.ctr)}.`,
      });
    }
  }

  // 3) 효율 좋은 날/캠페인으로 예산 집중
  if (best && worst && best.cpc !== null && worst.cpc !== null && best.name !== worst.name) {
    const unit = byDay ? '날' : '캠페인';
    actions.push({
      title: `CPC가 낮은 ${unit} 패턴에 예산을 집중하세요`,
      reason: `같은 계정 안에서도 ${unit}별 클릭당비용(CPC) 편차가 큽니다. 효율 높은 구간 비중을 늘리면 동일 예산으로 더 많은 클릭을 얻습니다.`,
      evidence: `최저 CPC ${best.name}: ${won(best.cpc)} vs 최고 CPC ${worst.name}: ${won(
        worst.cpc
      )} (격차 ${Math.round(((worst.cpc - best.cpc) / best.cpc) * 100)}%).`,
    });
  }

  // 4) 스케일업 중이면 일일 모니터링 권고
  if (trend === 'up') {
    const last = daily[daily.length - 1];
    const prev = daily[daily.length - 2];
    actions.push({
      title: '급증 구간 — CPC·CTR을 일 단위로 모니터링하세요',
      reason:
        '예산을 빠르게 올리면 학습 리셋·CPC 상승 위험이 있어, 효율 지표를 매일 확인하며 증액 속도를 조절해야 합니다.',
      evidence: `${prev.date} ${won(prev.spend)} → ${last.date} ${won(last.spend)} (${(
        last.spend / prev.spend
      ).toFixed(1)}배).`,
    });
  }

  return { headline, actions: actions.slice(0, 4), best, worst, byDay };
}

// =============================================================================
//  util
// =============================================================================
function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}
function avg(arr: number[]): number {
  return arr.length ? sum(arr) / arr.length : 0;
}
