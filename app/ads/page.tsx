import type { Metadata } from 'next';
import AdsDashboard from './AdsDashboard';

export const metadata: Metadata = {
  title: 'Meta Ads 대시보드 — 10_슈가놉_강미선',
  description: 'Meta Ads 실데이터 기반 광고 성과 대시보드 (KPI · 추이 · 캠페인 · AI 분석)',
};

export default function AdsPage() {
  return <AdsDashboard />;
}
