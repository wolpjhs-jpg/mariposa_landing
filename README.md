# 미국 주식 터미널 (US Stock Terminal)

키(API Key) 없이 호출되는 **야후 파이낸스 공개 API**만으로 만든 미국 주식 실시간 대시보드입니다.
다크 모드 · 터미널 느낌 · 한국어 UI · 30초 자동 갱신.

## 보여주는 것
- 주요 지수: S&P 500, 나스닥, 다우
- 대표 종목 7개: 애플, 마이크로소프트, 엔비디아, 알파벳, 아마존, 테슬라, 메타
- 원/달러 환율
- 각 항목: 현재가 + 등락(오르면 초록 / 내리면 빨강)
- 카드 클릭 → 가격 추이 차트(1일·5일·1개월·6개월·1년)
- 못 가져온 값은 "데이터 없음", 화면 우상단에 마지막 갱신 시각 표시

## 데이터
- 출처: `https://query1.finance.yahoo.com/v8/finance/chart` (키 불필요 공개 엔드포인트)
- 가짜/더미 숫자 없음. 못 받은 값은 표시하지 않고 "데이터 없음" 처리.
- 야후 CORS 제약을 피하려고 Next.js 서버 라우트(`/api/quotes`, `/api/history`)에서 프록시.

## 실행 방법
> Next.js 앱이므로 **Node.js**가 필요합니다. (이 PC에는 아직 미설치)

```bash
npm install      # 최초 1회: next/react 내려받기
npm run dev      # 개발 서버 실행
```
브라우저에서 http://localhost:3000 접속.

## 폴더 구조
```
app/
  layout.js            전역 레이아웃
  globals.css          다크 터미널 테마
  page.js              대시보드(카드 + 30초 갱신 + 차트 모달)
  api/quotes/route.js  현재가/등락 프록시
  api/history/route.js 가격 추이 프록시
```
