import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react';
import ShinyText from './components/ShinyText';

const VIDEO_SRC =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260328_105406_16f4600d-7a92-4292-b96e-b19156c7830a.mp4';

const NAV_LINKS = ['Home', 'About Us', 'Courses', 'Instructors', 'Testimonials', 'Blog'];

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <section className="relative h-screen w-full overflow-hidden bg-black font-sans">
      {/* ── Full-screen looping video background ───────────────── */}
      <video
        className="absolute inset-0 h-full w-full object-cover"
        src={VIDEO_SRC}
        autoPlay
        loop
        muted
        playsInline
      />
      {/* Subtle darkening for text legibility (does not block video) */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/70" />

      {/* ── Foreground content ─────────────────────────────────── */}
      <div className="relative z-10 flex h-full flex-col">
        <div className="mx-auto flex h-full w-full max-w-7xl flex-col px-5 sm:px-6 lg:px-8">
          {/* ── Navigation bar ───────────────────────────────── */}
          <nav className="flex items-center justify-between py-5 md:py-6">
            {/* Logo */}
            <a href="#" className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white">
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              <span className="text-lg font-semibold tracking-tight text-white">DesignPro</span>
            </a>

            {/* Desktop nav pill */}
            <div className="hidden items-center rounded-full border border-gray-700 bg-black/30 px-2 py-1.5 backdrop-blur-md lg:flex">
              {NAV_LINKS.map((link) => (
                <a
                  key={link}
                  href="#"
                  className="rounded-full px-3.5 py-1.5 text-sm text-white/80 transition-colors duration-200 hover:text-white"
                >
                  {link}
                </a>
              ))}
              <a
                href="#"
                className="ml-1 flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm text-white/80 transition-colors duration-200 hover:text-white"
              >
                Contact us
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Mobile hamburger */}
            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-700 text-white transition-colors hover:bg-white/10 lg:hidden"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </nav>

          {/* Mobile menu dropdown */}
          {menuOpen && (
            <div className="rounded-2xl border border-gray-700 bg-black/60 p-2 backdrop-blur-md lg:hidden">
              {[...NAV_LINKS, 'Contact us'].map((link) => (
                <a
                  key={link}
                  href="#"
                  className="flex items-center justify-between rounded-xl px-4 py-2.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {link}
                  {link === 'Contact us' && <ArrowUpRight className="h-4 w-4" />}
                </a>
              ))}
            </div>
          )}

          {/* ── Top section (two columns on lg) ──────────────── */}
          <div className="mt-8 grid grid-cols-1 gap-4 md:mt-10 lg:grid-cols-2 lg:gap-8">
            <p className="max-w-md text-sm text-white/80 md:text-base">
              We deliver transformative programs that empower emerging product designers with
              cutting-edge expertise and vision to thrive globally.
            </p>
            <p className="max-w-md text-sm text-white/80 md:text-base lg:justify-self-end lg:text-right">
              8000+ Talented Designers Launched !
            </p>
          </div>

          {/* ── Hero (centered, fills remaining space) ───────── */}
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <p className="mb-5 text-xs uppercase tracking-tight text-white/80 md:text-sm">
              Seats for Next Program Opening Soon
            </p>

            <h1 className="text-5xl font-medium leading-[0.85] tracking-tighter text-white sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl">
              <span className="block">Become</span>
              <span className="block">
                <ShinyText
                  text="Product Leader."
                  baseColor="#64CEFB"
                  shineColor="#ffffff"
                  speed={3}
                  spread={100}
                />
              </span>
            </h1>

            {/* ── CTA button ─────────────────────────────────── */}
            <a
              href="#"
              className="group mt-10 inline-flex items-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition-colors duration-300 hover:bg-gray-900 md:mt-12 md:px-8 md:py-4 md:text-base"
            >
              Apply for Next Enrollment
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
