import './globals.css';

export const metadata = {
  title: '미국 & 한국 주식 터미널',
  description: '키 없는 공개 API 기반 미국·한국 주식 실시간 대시보드',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
