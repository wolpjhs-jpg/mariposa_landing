'use client';

import { useEffect, useRef, useState } from 'react';

// 공개 HLS 테스트 스트림 (Mux — Big Buck Bunny). 실제 영상으로 교체해서 쓰면 됩니다.
const HLS_SRC = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
const HLS_JS_CDN = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';

const NAV = [
  { label: '작품', href: '#work' },
  { label: '서비스', href: '#services' },
  { label: '스튜디오', href: '#studio' },
  { label: '연락처', href: '#contact' },
];

const SERVICES = [
  {
    mark: '✺',
    title: '브랜드 필름',
    desc: '브랜드의 결을 담은 시네마틱 영상. 콘셉트부터 촬영, 색보정까지 한 호흡으로 완성합니다.',
  },
  {
    mark: '◆',
    title: '모션 그래픽',
    desc: '메시지에 리듬을 더하는 2D·3D 모션. 로고 모션부터 풀 캠페인까지 유연하게.',
  },
  {
    mark: '❖',
    title: '3D & 비주얼',
    desc: '제품과 공간을 감각적으로 재현하는 3D 비주얼라이제이션과 키 비주얼 디자인.',
  },
];

const WORK = [
  { title: 'AURA Skincare', tag: '브랜드 필름', grad: 'linear-gradient(135deg, #5eead4, #4a90ff)' },
  { title: 'Nimbus App', tag: '프로덕트 모션', grad: 'linear-gradient(135deg, #f6465d, #f0b429)' },
  { title: 'Volt Mobility', tag: '캠페인', grad: 'linear-gradient(135deg, #7c3aed, #4a90ff)' },
  { title: 'Maru Coffee', tag: '3D 비주얼', grad: 'linear-gradient(135deg, #f0b429, #5eead4)' },
  { title: 'Orbit Finance', tag: '모션 그래픽', grad: 'linear-gradient(135deg, #4a90ff, #5eead4)' },
  { title: 'Pulse Festival', tag: '타이틀 시퀀스', grad: 'linear-gradient(135deg, #f6465d, #7c3aed)' },
];

const STATS = [
  { n: '120+', l: '완성한 프로젝트' },
  { n: '48', l: '협업 브랜드' },
  { n: '15', l: '수상 경력' },
  { n: '8년', l: '스튜디오 운영' },
];

// hls.js 스크립트를 한 번만 로드
function loadHlsScript() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.Hls) return Promise.resolve(window.Hls);
  if (window.__hlsPromise) return window.__hlsPromise;

  window.__hlsPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = HLS_JS_CDN;
    s.async = true;
    s.onload = () => resolve(window.Hls || null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return window.__hlsPromise;
}

function useHlsVideo(src) {
  const videoRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let hls = null;
    let cancelled = false;
    const markReady = () => !cancelled && setReady(true);

    // Safari/iOS는 HLS 네이티브 재생 지원
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      video.addEventListener('loadeddata', markReady, { once: true });
      video.play().catch(() => {});
    } else {
      loadHlsScript().then((Hls) => {
        if (cancelled || !video) return;
        if (Hls && Hls.isSupported()) {
          hls = new Hls({ enableWorker: true, lowLatencyMode: false });
          hls.loadSource(src);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            markReady();
            video.play().catch(() => {});
          });
        } else {
          video.src = src;
          video.addEventListener('loadeddata', markReady, { once: true });
        }
      });
    }

    return () => {
      cancelled = true;
      if (hls) hls.destroy();
    };
  }, [src]);

  return { videoRef, ready };
}

// 스크롤 진입 시 페이드업으로 드러나는 래퍼
function Reveal({ children, delay = 0, style, as: Tag = 'div' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      style={{
        ...style,
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : 'translateY(28px)',
        transition: `opacity .8s ease ${delay}s, transform .8s cubic-bezier(.22,1,.36,1) ${delay}s`,
      }}
    >
      {children}
    </Tag>
  );
}

function SectionLabel({ children }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 9,
        fontSize: 12.5,
        fontWeight: 600,
        letterSpacing: '0.16em',
        textTransform: 'uppercase',
        color: 'var(--accent)',
      }}
    >
      <span style={{ width: 22, height: 1, background: 'var(--accent)', opacity: 0.7 }} />
      {children}
    </span>
  );
}

export default function LandingPage() {
  const { videoRef, ready } = useHlsVideo(HLS_SRC);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const wrap = { maxWidth: 1200, margin: '0 auto', padding: '0 clamp(20px, 5vw, 56px)' };

  return (
    <div style={{ position: 'relative', background: 'var(--bg)' }}>
      {/* ── 글래스모픽 헤더 (전역 고정) ──────────────────────── */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: scrolled ? '14px clamp(20px, 5vw, 56px)' : '22px clamp(20px, 5vw, 56px)',
          background: scrolled ? 'rgba(12,15,22,0.62)' : 'rgba(12,15,22,0.18)',
          backdropFilter: 'blur(18px) saturate(160%)',
          WebkitBackdropFilter: 'blur(18px) saturate(160%)',
          borderBottom: `1px solid ${scrolled ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.05)'}`,
          transition: 'all .35s cubic-bezier(.22,1,.36,1)',
        }}
      >
        <a
          href="#top"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            textDecoration: 'none',
            color: '#fff',
            fontWeight: 800,
            fontSize: 17,
            letterSpacing: '-0.01em',
          }}
        >
          <span
            style={{
              display: 'grid',
              placeItems: 'center',
              width: 30,
              height: 30,
              borderRadius: 9,
              background: 'linear-gradient(135deg, var(--accent), #4a90ff)',
              color: '#05201a',
              fontSize: 16,
              fontWeight: 900,
              boxShadow: '0 6px 18px -6px rgba(94,234,212,0.6)',
            }}
          >
            ✦
          </span>
          MARIPOSA
        </a>

        <nav className="lp-nav" style={{ display: 'flex', alignItems: 'center', gap: 'clamp(14px, 2.6vw, 34px)' }}>
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              style={{
                color: 'rgba(255,255,255,0.78)',
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 500,
                transition: 'color .2s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.78)')}
            >
              {n.label}
            </a>
          ))}
          <a
            href="#contact"
            style={{
              marginLeft: 6,
              padding: '9px 18px',
              borderRadius: 999,
              fontSize: 14,
              fontWeight: 600,
              textDecoration: 'none',
              color: '#05201a',
              background: 'rgba(255,255,255,0.92)',
              border: '1px solid rgba(255,255,255,0.5)',
              transition: 'transform .2s ease, background .2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.background = '#fff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'none';
              e.currentTarget.style.background = 'rgba(255,255,255,0.92)';
            }}
          >
            문의하기
          </a>
        </nav>
      </header>

      {/* ── HERO: 풀스크린 HLS 영상 (스크롤하면 지나감) ───────── */}
      <section id="top" style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, zIndex: 0, background: '#05070b' }}>
          <video
            ref={videoRef}
            muted
            loop
            autoPlay
            playsInline
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: ready ? 1 : 0,
              transform: ready ? 'scale(1)' : 'scale(1.06)',
              transition: 'opacity 1.4s ease, transform 6s ease-out',
              filter: 'saturate(1.05) contrast(1.02)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(105deg, rgba(5,7,11,0.78) 0%, rgba(5,7,11,0.32) 38%, rgba(5,7,11,0.06) 62%, rgba(5,7,11,0.30) 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(0deg, rgba(10,12,17,1) 0%, rgba(5,7,11,0.20) 30%, rgba(5,7,11,0) 56%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              boxShadow: 'inset 0 0 320px 60px rgba(0,0,0,0.55)',
              pointerEvents: 'none',
            }}
          />
        </div>

        {/* 히어로 카피 (좌하단) */}
        <div
          style={{
            position: 'relative',
            zIndex: 10,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            alignItems: 'flex-start',
            padding: 'clamp(28px, 5vw, 64px)',
            paddingBottom: 'clamp(48px, 8vh, 92px)',
          }}
        >
          <div style={{ maxWidth: 760 }}>
            <span
              className="lp-rise"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 13px',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 600,
                letterSpacing: '0.04em',
                color: 'rgba(255,255,255,0.92)',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.16)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                animationDelay: '.05s',
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)', boxShadow: '0 0 10px var(--accent)' }} />
              모션 디자인 스튜디오
            </span>

            <h1
              className="lp-rise"
              style={{
                margin: '20px 0 0',
                color: '#fff',
                fontSize: 'clamp(40px, 7vw, 88px)',
                lineHeight: 1.02,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                textShadow: '0 18px 60px rgba(0,0,0,0.5)',
                animationDelay: '.14s',
              }}
            >
              움직임으로
              <br />
              이야기를 만듭니다
            </h1>

            <p
              className="lp-rise"
              style={{
                margin: '22px 0 0',
                maxWidth: 520,
                fontSize: 'clamp(15px, 1.6vw, 18px)',
                lineHeight: 1.6,
                color: 'rgba(255,255,255,0.74)',
                animationDelay: '.22s',
              }}
            >
              브랜드를 위한 시네마틱 영상과 모션 그래픽. 한 프레임 한 프레임, 감각적인 리듬으로 메시지를 전합니다.
            </p>

            <div className="lp-rise" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 30, animationDelay: '.3s' }}>
              <a
                href="#work"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '14px 26px',
                  borderRadius: 999,
                  fontSize: 15,
                  fontWeight: 700,
                  textDecoration: 'none',
                  color: '#05201a',
                  background: 'linear-gradient(135deg, var(--accent), #7ef0dc)',
                  boxShadow: '0 14px 34px -12px rgba(94,234,212,0.7)',
                  transition: 'transform .2s ease, box-shadow .2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 20px 44px -12px rgba(94,234,212,0.85)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 14px 34px -12px rgba(94,234,212,0.7)';
                }}
              >
                작품 보기 <span style={{ fontSize: 17 }}>→</span>
              </a>
              <a
                href="#contact"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '14px 24px',
                  borderRadius: 999,
                  fontSize: 15,
                  fontWeight: 600,
                  textDecoration: 'none',
                  color: '#fff',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  transition: 'background .2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.16)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
              >
                프로젝트 문의
              </a>
            </div>
          </div>
        </div>

        {!ready && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 5,
              display: 'grid',
              placeItems: 'center',
              color: 'rgba(255,255,255,0.5)',
              fontSize: 13,
              letterSpacing: '0.1em',
            }}
          >
            LOADING…
          </div>
        )}
      </section>

      {/* ── 스탯 띠 ──────────────────────────────────────────── */}
      <section style={{ borderBottom: '1px solid var(--border-soft)' }}>
        <div
          style={{
            ...wrap,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 24,
            padding: '38px clamp(20px, 5vw, 56px)',
          }}
        >
          {STATS.map((s, i) => (
            <Reveal key={s.l} delay={i * 0.06} style={{ textAlign: 'center' }}>
              <div className="tnum" style={{ fontSize: 34, fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.02em' }}>
                {s.n}
              </div>
              <div style={{ marginTop: 6, fontSize: 13, color: 'var(--muted)' }}>{s.l}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── 서비스 ───────────────────────────────────────────── */}
      <section id="services" style={{ ...wrap, padding: 'clamp(72px, 11vh, 130px) clamp(20px, 5vw, 56px)' }}>
        <Reveal>
          <SectionLabel>What we do</SectionLabel>
          <h2 style={{ margin: '18px 0 0', fontSize: 'clamp(28px, 4.4vw, 46px)', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text)', maxWidth: 620, lineHeight: 1.12 }}>
            아이디어를 움직이는 이미지로 바꾸는 세 가지 방법
          </h2>
        </Reveal>

        <div
          style={{
            marginTop: 46,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 18,
          }}
        >
          {SERVICES.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.08}>
              <article
                className="lp-card"
                style={{
                  height: '100%',
                  padding: '28px 26px 30px',
                  borderRadius: 18,
                  background: 'linear-gradient(180deg, var(--panel), var(--panel-2))',
                  border: '1px solid var(--border)',
                  transition: 'transform .2s ease, border-color .2s ease, box-shadow .2s ease',
                }}
              >
                <span
                  style={{
                    display: 'grid',
                    placeItems: 'center',
                    width: 50,
                    height: 50,
                    borderRadius: 14,
                    fontSize: 22,
                    color: 'var(--accent)',
                    background: 'rgba(94,234,212,0.10)',
                    border: '1px solid rgba(94,234,212,0.22)',
                  }}
                >
                  {s.mark}
                </span>
                <h3 style={{ margin: '20px 0 0', fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>{s.title}</h3>
                <p style={{ margin: '10px 0 0', fontSize: 14, lineHeight: 1.65, color: 'var(--muted)' }}>{s.desc}</p>
                <span style={{ display: 'inline-block', marginTop: 18, fontSize: 13, fontWeight: 600, color: 'var(--accent)' }}>
                  자세히 보기 →
                </span>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── 선택된 작업 ──────────────────────────────────────── */}
      <section id="work" style={{ ...wrap, padding: '0 clamp(20px, 5vw, 56px) clamp(72px, 11vh, 130px)' }}>
        <Reveal>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <div>
              <SectionLabel>Selected work</SectionLabel>
              <h2 style={{ margin: '18px 0 0', fontSize: 'clamp(28px, 4.4vw, 46px)', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text)' }}>
                최근 작업
              </h2>
            </div>
            <a href="#contact" style={{ fontSize: 14, fontWeight: 600, color: 'var(--muted)', textDecoration: 'none' }}>
              전체 포트폴리오 →
            </a>
          </div>
        </Reveal>

        <div
          style={{
            marginTop: 36,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: 18,
          }}
        >
          {WORK.map((w, i) => (
            <Reveal key={w.title} delay={(i % 3) * 0.08}>
              <a
                href="#"
                className="lp-work"
                style={{
                  display: 'block',
                  borderRadius: 18,
                  overflow: 'hidden',
                  border: '1px solid var(--border)',
                  textDecoration: 'none',
                  background: 'var(--panel)',
                }}
              >
                <div style={{ position: 'relative', aspectRatio: '4 / 3', background: w.grad, overflow: 'hidden' }}>
                  <span
                    className="lp-work-sheen"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.22) 50%, transparent 70%)',
                      transform: 'translateX(-100%)',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      left: 14,
                      top: 14,
                      padding: '5px 11px',
                      borderRadius: 999,
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: '#fff',
                      background: 'rgba(0,0,0,0.4)',
                      backdropFilter: 'blur(6px)',
                      WebkitBackdropFilter: 'blur(6px)',
                    }}
                  >
                    {w.tag}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px' }}>
                  <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{w.title}</span>
                  <span style={{ fontSize: 16, color: 'var(--muted)' }}>↗</span>
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── CTA 밴드 ─────────────────────────────────────────── */}
      <section id="contact" style={{ ...wrap, padding: '0 clamp(20px, 5vw, 56px) clamp(72px, 11vh, 120px)' }}>
        <Reveal>
          <div
            style={{
              position: 'relative',
              overflow: 'hidden',
              borderRadius: 26,
              padding: 'clamp(40px, 7vw, 76px)',
              textAlign: 'center',
              background: 'linear-gradient(135deg, rgba(94,234,212,0.14), rgba(74,144,255,0.10))',
              border: '1px solid var(--border)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'radial-gradient(600px 300px at 50% -40%, rgba(94,234,212,0.18), transparent 70%)',
                pointerEvents: 'none',
              }}
            />
            <h2 style={{ position: 'relative', margin: 0, fontSize: 'clamp(30px, 5vw, 56px)', fontWeight: 800, letterSpacing: '-0.025em', color: 'var(--text)', lineHeight: 1.08 }}>
              다음 프로젝트,
              <br />
              함께 움직여볼까요?
            </h2>
            <p style={{ position: 'relative', margin: '18px auto 0', maxWidth: 480, fontSize: 16, lineHeight: 1.6, color: 'var(--muted)' }}>
              아이디어 단계여도 좋습니다. 가볍게 이야기 나누고 방향을 잡아드릴게요.
            </p>
            <a
              href="mailto:hello@mariposa.studio"
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 9,
                marginTop: 28,
                padding: '15px 30px',
                borderRadius: 999,
                fontSize: 15,
                fontWeight: 700,
                textDecoration: 'none',
                color: '#05201a',
                background: 'linear-gradient(135deg, var(--accent), #7ef0dc)',
                boxShadow: '0 14px 34px -12px rgba(94,234,212,0.7)',
                transition: 'transform .2s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-2px)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
            >
              hello@mariposa.studio <span style={{ fontSize: 17 }}>→</span>
            </a>
          </div>
        </Reveal>
      </section>

      {/* ── 푸터 ─────────────────────────────────────────────── */}
      <footer style={{ borderTop: '1px solid var(--border-soft)' }}>
        <div
          style={{
            ...wrap,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 18,
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '28px clamp(20px, 5vw, 56px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, color: 'var(--text)' }}>
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 26,
                height: 26,
                borderRadius: 8,
                background: 'linear-gradient(135deg, var(--accent), #4a90ff)',
                color: '#05201a',
                fontSize: 14,
                fontWeight: 900,
              }}
            >
              ✦
            </span>
            MARIPOSA
          </div>
          <div style={{ display: 'flex', gap: 22, fontSize: 13, color: 'var(--muted)' }}>
            <a href="#" style={{ textDecoration: 'none', color: 'inherit' }}>Instagram</a>
            <a href="#" style={{ textDecoration: 'none', color: 'inherit' }}>Vimeo</a>
            <a href="#" style={{ textDecoration: 'none', color: 'inherit' }}>Behance</a>
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)' }}>© 2026 Mariposa Studio. All rights reserved.</div>
        </div>
      </footer>

      <style>{`
        html { scroll-behavior: smooth; }
        @keyframes lpRise {
          from { opacity: 0; transform: translateY(26px); filter: blur(6px); }
          to   { opacity: 1; transform: none; filter: blur(0); }
        }
        .lp-rise { opacity: 0; animation: lpRise .9s cubic-bezier(.22,1,.36,1) both; }
        .lp-card:hover {
          transform: translateY(-4px);
          border-color: rgba(94,234,212,0.4);
          box-shadow: 0 20px 44px -24px rgba(0,0,0,0.8);
        }
        .lp-work { transition: transform .25s ease, border-color .25s ease; }
        .lp-work:hover { transform: translateY(-4px); border-color: rgba(94,234,212,0.4); }
        .lp-work:hover .lp-work-sheen { transform: translateX(100%); transition: transform .9s ease; }
        @media (max-width: 640px) {
          .lp-nav a:not(:last-child) { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lp-rise { animation: none !important; opacity: 1 !important; }
          html { scroll-behavior: auto; }
        }
      `}</style>
    </div>
  );
}
