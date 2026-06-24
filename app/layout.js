import './globals.css';

export const metadata = {
  title: 'MARIPOSA — 모션 디자인 스튜디오',
  description: '브랜드를 위한 시네마틱 영상과 모션 그래픽. 움직임으로 이야기를 만듭니다.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
