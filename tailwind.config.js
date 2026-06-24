/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Pretendard Variable',
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'Segoe UI',
          'Roboto',
          'Apple SD Gothic Neo',
          'Noto Sans KR',
          'sans-serif',
        ],
      },
      colors: {
        // 한국식 등락색: 상승=빨강, 하락=파랑
        up: '#f6465d',
        down: '#4a90ff',
        accent: '#5eead4',
        warn: '#f0b429',
      },
    },
  },
  // 기존 랜딩/터미널 페이지(인라인 스타일 기반)의 모양이 바뀌지 않도록 preflight 비활성화
  corePlugins: {
    preflight: false,
  },
  plugins: [],
};
