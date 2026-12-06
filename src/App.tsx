/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowDown, ArrowRight, Download, ExternalLink, Menu, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import QiloDemoDrawer from './components/QiloDemoDrawer';
import QiloMobilePhonePreview from './components/QiloMobilePhonePreview';
import QiloTerminalCanvas from './components/QiloTerminalCanvas';
import { QILO_SITE_CONFIG } from './config/siteConfig';
import {
  FINISH_OPTIONS,
  FinishId,
  QILO_SECTIONS,
} from './data/qiloSections';
import { isWebDesktopViewport } from './lib/viewport';

export default function App() {
  const [activeSection, setActiveSection] = useState(0);
  const [selectedFinishId, setSelectedFinishId] = useState<FinishId>('cobalt');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('pro');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? isWebDesktopViewport(window.innerWidth, window.innerHeight)
      : true
  );
  const [isTablet, setIsTablet] = useState(() =>
    typeof window !== 'undefined'
      ? !isWebDesktopViewport(window.innerWidth, window.innerHeight) &&
        window.innerWidth >= 768
      : false
  );

  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const activeSectionRef = useRef(activeSection);
  activeSectionRef.current = activeSection;
  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const scrollAnimFrameRef = useRef<number>(0);
  const isProgrammaticScrollRef = useRef(false);
  const snapLockUntilRef = useRef(0);

  const smoothScrollToIndex = (nextIdx: number) => {
    const clampedIdx = Math.min(Math.max(nextIdx, 0), QILO_SECTIONS.length - 1);
    const target = sectionRefs.current[clampedIdx];
    if (!target) return;

    if (scrollAnimFrameRef.current) {
      cancelAnimationFrame(scrollAnimFrameRef.current);
      scrollAnimFrameRef.current = 0;
    }

    const startY = window.scrollY;
    const isDesktopViewport = isWebDesktopViewport(
      window.innerWidth,
      window.innerHeight
    );
    const headerOffset = isDesktopViewport ? 0 : 68;
    const targetY =
      clampedIdx === 0 ? 0 : Math.max(0, target.offsetTop - headerOffset);
    const distance = targetY - startY;

    setActiveSection(clampedIdx);

    if (reducedMotionRef.current || Math.abs(distance) < 2) {
      window.scrollTo(0, targetY);
      snapLockUntilRef.current = performance.now() + 120;
      return;
    }

    const duration = 760;
    const startTime = performance.now();
    isProgrammaticScrollRef.current = true;
    snapLockUntilRef.current = startTime + duration + 60;

    // Silky easeInOutCubic for natural acceleration & soft magnetic landing
    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeInOutCubic(progress);
      window.scrollTo(0, startY + distance * eased);

      if (progress < 1) {
        scrollAnimFrameRef.current = requestAnimationFrame(step);
      } else {
        scrollAnimFrameRef.current = 0;
        isProgrammaticScrollRef.current = false;
      }
    };

    scrollAnimFrameRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);

    const syncViewportMode = () => {
      const desktopMode = isWebDesktopViewport(
        window.innerWidth,
        window.innerHeight
      );
      setIsDesktop(desktopMode);
      setIsTablet(!desktopMode && window.innerWidth >= 768);
    };
    syncViewportMode();
    window.addEventListener('resize', syncViewportMode);
    window.addEventListener('orientationchange', syncViewportMode);

    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('resize', syncViewportMode);
      window.removeEventListener('orientationchange', syncViewportMode);
      if (scrollAnimFrameRef.current) {
        cancelAnimationFrame(scrollAnimFrameRef.current);
      }
    };
  }, []);

  // Scrollspy (yields while programmatic glide is running to prevent flicker)
  useEffect(() => {
    const elements = sectionRefs.current.filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScrollRef.current) return;
        let bestIdx = -1;
        let bestRatio = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            const idx = Number(entry.target.getAttribute('data-section-index'));
            if (!Number.isNaN(idx)) {
              bestRatio = entry.intersectionRatio;
              bestIdx = idx;
            }
          }
        });
        if (bestIdx >= 0) {
          setActiveSection(bestIdx);
        }
      },
      {
        threshold: [0.15, 0.35, 0.6],
        rootMargin: '-12% 0px -25% 0px',
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Magnetic wheel & keyboard stepping on desktop (native touch scroll preserved on mobile)
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (drawerOpenRef.current) return;
      if (!isWebDesktopViewport(window.innerWidth, window.innerHeight)) return;
      if (Math.abs(e.deltaY) < 6) return;

      const current = activeSectionRef.current;
      const lastIdx = QILO_SECTIONS.length - 1;
      const direction = e.deltaY > 0 ? 1 : -1;

      e.preventDefault();
      if (performance.now() < snapLockUntilRef.current) return;

      const nextIdx = Math.min(Math.max(current + direction, 0), lastIdx);
      if (nextIdx !== current) {
        smoothScrollToIndex(nextIdx);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (drawerOpenRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        const nextIdx = Math.min(activeSectionRef.current + 1, QILO_SECTIONS.length - 1);
        if (nextIdx !== activeSectionRef.current) {
          e.preventDefault();
          smoothScrollToIndex(nextIdx);
        }
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        const prevIdx = Math.max(activeSectionRef.current - 1, 0);
        if (prevIdx !== activeSectionRef.current) {
          e.preventDefault();
          smoothScrollToIndex(prevIdx);
        }
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const activeFinish = useMemo(
    () => FINISH_OPTIONS.find((f) => f.id === selectedFinishId) ?? FINISH_OPTIONS[1],
    [selectedFinishId]
  );

  const navItems = useMemo(
    () =>
      QILO_SECTIONS.map((s, idx) => ({ ...s, idx })).filter((s) => Boolean(s.navLabel)),
    []
  );

  const scrollToSection = (id: string) => {
    const idx = QILO_SECTIONS.findIndex((s) => s.id === id);
    if (idx >= 0) {
      smoothScrollToIndex(idx);
    }
  };

  const scrollToMobilePreview = () => {
    if (window.innerWidth >= 768) {
      scrollToSection(QILO_SECTIONS[1].id);
      return;
    }
    const previewEl = document.getElementById('mobile-preview');
    if (!previewEl) {
      scrollToSection(QILO_SECTIONS[1].id);
      return;
    }
    const targetY = Math.max(0, previewEl.offsetTop - 68);
    window.scrollTo({
      top: targetY,
      behavior: reducedMotionRef.current ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="relative min-h-screen bg-[#F6F8FB] bg-studio-grid text-[#0B111B]">
      {/* Dynamic Studio Stage Glow tracking the active 3D Galaxy S26 Ultra side (Desktop & Landscape Tablet) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 hidden transition-transform duration-700 ease-out tweb:block lg:block"
        style={{
          background: `radial-gradient(640px circle at ${
            QILO_SECTIONS[activeSection]?.alignment === 'right' ? '28%' : '72%'
          } 48%, ${activeFinish.hex}22 0%, rgba(56,189,248,0.06) 44%, transparent 74%)`,
        }}
      />

      {/* Persistent Fixed 3D Hardware Stage (Desktop >= 1024px or Tablet Landscape) */}
      {isDesktop && (
        <QiloTerminalCanvas
          activeSection={activeSection}
          activeFinish={activeFinish}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Top Navigation Bar — Clean 1-Row Mobile, Tablet & Desktop Header */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-slate-900/10 bg-[#F6F8FB]/94 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-3 px-4 py-3 sm:px-6 md:gap-4 md:px-8 tweb:px-10 lg:gap-8 lg:px-16 lg:py-4">
          {/* Zone 1: Brand logo */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              scrollToSection('hero');
            }}
            className="flex items-center shrink-0"
          >
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/image_fbdcec10.png`}
              alt="Qilo Kasir & POS"
              className="h-7 w-auto object-contain mix-blend-multiply sm:h-8 lg:h-9"
            />
          </a>

          {/* Zone 2: 4–5 clean single-line text nav links (Tablet & Desktop) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-4 text-[13px] font-medium text-slate-600 lg:gap-7 lg:text-sm"
          >
            {navItems.map((item) => {
              const isActive = activeSection === item.idx;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'font-semibold text-[#0B111B]' : 'hover:text-[#0B111B]'
                  }`}
                >
                  {item.navLabel}
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] transition-opacity duration-200"
                    style={{
                      backgroundColor: activeFinish.textHex,
                      opacity: isActive ? 1 : 0,
                    }}
                  />
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Dashboard CTA + Mobile Menu Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={QILO_SITE_CONFIG.dashboardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-transform hover:scale-[1.02] active:scale-[0.98] sm:px-5 sm:py-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0B111B]"
              style={{ backgroundColor: activeFinish.hex }}
            >
              Dashboard
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-900/12 bg-white text-[#0B111B] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Menu navigasi mobile"
            className="border-t border-slate-900/10 bg-[#F6F8FB] px-4 py-2.5 md:hidden"
          >
            <div className="flex flex-col divide-y divide-slate-900/6">
              {navItems.map((item) => {
                const isActive = activeSection === item.idx;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      scrollToSection(item.id);
                    }}
                    className={`flex items-center justify-between py-2.5 text-sm transition-colors ${
                      isActive ? 'font-bold text-[#0369A1]' : 'font-medium text-slate-700'
                    }`}
                  >
                    <span>{item.navLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-50" />
                  </a>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Scrollytelling Sections Overlay */}
      <main className="relative z-20 pb-2 tweb:pb-0 tweb:pointer-events-none lg:pb-0 lg:pointer-events-none">
        {QILO_SECTIONS.map((section, idx) => {
          const isHero = idx === 0;
          const isFinal = idx === QILO_SECTIONS.length - 1;
          const isRightAligned = section.alignment === 'right';

          return (
            <section
              key={section.id}
              id={section.id}
              data-section-index={idx}
              ref={(el) => {
                sectionRefs.current[idx] = el;
              }}
              className="relative flex flex-col justify-start tweb:h-screen tweb:overflow-hidden tweb:justify-center lg:h-screen lg:overflow-hidden lg:justify-center"
            >
              <div
                className={`relative mx-auto flex w-full max-w-[1520px] flex-col px-4 sm:px-6 md:px-8 tweb:px-10 lg:px-16 ${
                  isHero
                    ? 'min-h-[100dvh] justify-between pt-20 pb-6 sm:pt-24 sm:pb-8 md:min-h-0 md:pt-24 md:pb-6 tweb:h-full tweb:pt-18 tweb:pb-5 lg:h-full lg:pt-20 lg:pb-6'
                    : isFinal
                    ? 'pt-3 pb-6 sm:pt-5 sm:pb-10 md:pt-4 md:pb-8 tweb:h-full tweb:justify-between tweb:pt-18 tweb:pb-5 lg:h-full lg:justify-between lg:pt-20 lg:pb-6'
                    : 'py-2.5 sm:py-3.5 md:py-3.5 tweb:py-16 lg:py-20'
                }`}
              >
                <div
                  className={
                    isHero
                      ? 'flex flex-col md:grid md:grid-cols-[minmax(0,1.15fr)_minmax(240px,0.85fr)] md:items-center md:gap-8 tweb:flex tweb:flex-col tweb:items-start tweb:gap-0 lg:flex lg:flex-col lg:items-start lg:gap-0'
                      : `flex flex-col ${isRightAligned ? 'tweb:items-end lg:items-end' : 'tweb:items-start lg:items-start'}`
                  }
                >
                  <div
                    className={`tweb:pointer-events-auto lg:pointer-events-auto w-full ${
                      isHero
                        ? 'max-w-[540px] md:max-w-none tweb:max-w-[380px] lg:max-w-[440px] xl:max-w-[540px] 2xl:max-w-[620px]'
                        : !isFinal
                        ? 'max-w-[540px] md:max-w-none tweb:max-w-[380px] lg:max-w-[440px] xl:max-w-[540px] 2xl:max-w-[620px] rounded-2xl border border-slate-900/10 bg-white p-5 shadow-xs sm:p-7 md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] md:items-center md:gap-8 tweb:block tweb:rounded-none tweb:border-0 tweb:bg-transparent tweb:p-0 tweb:shadow-none lg:block lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none'
                        : 'max-w-[540px] md:max-w-none tweb:max-w-[380px] lg:max-w-[440px] xl:max-w-[540px] 2xl:max-w-[620px] rounded-2xl border border-slate-900/10 bg-white p-5 shadow-xs sm:p-7 tweb:rounded-none tweb:border-0 tweb:bg-transparent tweb:p-0 tweb:shadow-none lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none'
                    }`}
                  >
                    <div className={!isHero && !isFinal ? 'min-w-0' : ''}>
                      {/* Kicker */}
                      <p
                        className="font-mono-tabular text-[11px] font-bold tracking-wider sm:text-xs xl:text-sm"
                        style={{
                          color: !isHero && !isFinal ? '#0B111B' : activeFinish.textHex,
                        }}
                      >
                        {section.kicker}
                      </p>

                      {/* Display Headline */}
                      {isHero ? (
                        <h1 className="mt-2 font-display text-[clamp(2.2rem,9vw,3.4rem)] font-extrabold italic leading-[1.0] tracking-tight text-[#0B111B] [text-wrap:balance] md:text-[clamp(2.6rem,4.8vw,3.5rem)] tweb:mt-2 tweb:text-[clamp(2.2rem,4.2vw,3.1rem)] tweb:leading-[0.94] lg:mt-2.5 lg:text-[clamp(2.8rem,4.6vw,5.6rem)] lg:leading-[0.92]">
                          {section.headline}
                        </h1>
                      ) : (
                        <h2
                          className={`mt-2 font-display font-extrabold italic leading-[1.02] tracking-tight [text-wrap:balance] tweb:mt-2 tweb:leading-[0.95] lg:mt-2.5 lg:leading-[0.94] ${
                            isFinal
                              ? 'text-[#0B111B] text-[clamp(1.95rem,7.8vw,2.75rem)] md:text-[clamp(2.15rem,4vw,2.9rem)] tweb:text-[clamp(2rem,3.8vw,2.75rem)] lg:text-[clamp(2.35rem,3.9vw,4.4rem)]'
                              : 'text-[clamp(2rem,8vw,3.1rem)] md:text-[clamp(2.15rem,4vw,3rem)] tweb:text-[clamp(2.1rem,4.2vw,3rem)] lg:text-[clamp(2.6rem,4.5vw,5.2rem)]'
                          }`}
                          style={!isFinal ? { color: activeFinish.textHex } : undefined}
                        >
                          {section.headline}
                        </h2>
                      )}

                      {/* Description */}
                      <p
                        className={`max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base tweb:text-[14px] lg:text-[15px] xl:text-[17px] ${
                          isFinal ? 'mt-2.5 tweb:mt-2.5 lg:mt-3' : 'mt-3 tweb:mt-3.5 lg:mt-5'
                        }`}
                      >
                        {section.description}
                      </p>

                      {/* Hero Action Buttons */}
                      {isHero && (
                        <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3.5 md:mt-6 tweb:mt-5 lg:mt-8">
                          <a
                            href={QILO_SITE_CONFIG.downloadApkUrl}
                            download="QiloPOS.apk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold text-white shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98] sm:px-6 sm:py-3.5 sm:text-sm whitespace-nowrap"
                            style={{ backgroundColor: activeFinish.hex }}
                          >
                            <Download className="h-4 w-4" />
                            <span>Unduh Qilo Gratis</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => scrollToSection(QILO_SECTIONS[1].id)}
                            className="inline-flex items-center gap-2 rounded-full border border-slate-900/15 bg-white px-5 py-3 text-xs font-semibold text-[#0B111B] shadow-xs transition-colors hover:border-slate-900/35 sm:px-6 sm:py-3.5 sm:text-sm whitespace-nowrap"
                          >
                            <span>Lihat Fitur</span>
                          </button>
                        </div>
                      )}

                      {/* Final Section Download CTA */}
                      {isFinal && (
                        <div className="mt-5 sm:mt-7 tweb:mt-6 lg:mt-8">
                          <a
                            href={QILO_SITE_CONFIG.downloadApkUrl}
                            download="QiloPOS.apk"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98] sm:w-auto sm:px-7 whitespace-nowrap"
                            style={{ backgroundColor: activeFinish.hex }}
                          >
                            <span>Unduh Qilo Gratis</span>
                            <ArrowRight className="h-4 w-4" />
                          </a>

                          {/* Mobile & Portrait Tablet-only compact 3-column stats right inside final card */}
                          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-900/10 pt-4 md:gap-6 md:pt-5 tweb:hidden lg:hidden">
                            {section.stats.map((stat, sIdx) => (
                              <div key={stat.label}>
                                <div
                                  className="font-display text-xl font-extrabold italic leading-none tracking-tight tabular-nums sm:text-3xl"
                                  style={{
                                    color: sIdx === 0 ? activeFinish.textHex : '#0B111B',
                                  }}
                                >
                                  {stat.value}
                                </div>
                                <div className="mt-1 font-mono-tabular text-[9px] font-semibold leading-tight tracking-wider text-slate-500 sm:text-[11px]">
                                  {stat.label}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Section Metrics Strip (non-hero, non-final) */}
                    {!isHero && !isFinal && (
                      <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-900/10 pt-4 sm:mt-8 sm:flex sm:flex-wrap sm:items-start sm:gap-10 sm:pt-6 md:mt-0 md:grid md:grid-cols-1 md:gap-5 md:border-t-0 md:border-l md:border-slate-900/10 md:pl-8 md:pt-0 tweb:mt-6 tweb:flex tweb:flex-wrap tweb:items-start tweb:gap-7 tweb:border-l-0 tweb:border-t tweb:pl-0 tweb:pt-5 lg:mt-8 lg:flex lg:flex-wrap lg:items-start lg:gap-8 lg:border-l-0 lg:border-t lg:pl-0 lg:pt-6 xl:gap-10">
                        {section.stats.map((stat) => (
                          <div key={stat.label}>
                            <div className="font-display text-2xl font-extrabold italic tracking-tight text-[#0B111B] tabular-nums sm:text-4xl tweb:text-3xl lg:text-4xl xl:text-5xl">
                              {stat.value}
                            </div>
                            <div className="mt-1 font-mono-tabular text-[10px] font-semibold tracking-wider text-slate-500 sm:text-[11px]">
                              {stat.label}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Portrait Tablet inline 3D Phone Showcase alongside Hero copy */}
                  {isHero && isTablet && (
                    <div>
                      <QiloMobilePhonePreview
                        activeFinish={activeFinish}
                        reducedMotion={reducedMotion}
                      />
                    </div>
                  )}
                </div>

                {/* Hero Bottom Telemetry & Scroll Prompt */}
                {isHero && (
                  <div className="tweb:pointer-events-auto lg:pointer-events-auto mt-6 flex flex-col justify-between gap-4 border-t border-slate-900/10 pt-4 sm:mt-8 sm:flex-row sm:items-end sm:gap-6 sm:pt-5 md:mt-7 tweb:mt-4 tweb:pt-4 lg:mt-6 lg:pt-5">
                    <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 sm:flex sm:flex-wrap sm:gap-8 tweb:gap-6 lg:gap-7 xl:gap-10">
                      {section.stats.map((stat, sIdx) => (
                        <div key={stat.label}>
                          <div
                            className="font-display text-2xl font-extrabold italic tracking-tight tabular-nums sm:text-3xl tweb:text-2xl lg:text-3xl xl:text-4xl"
                            style={{
                              color:
                                sIdx === section.stats.length - 1
                                  ? activeFinish.textHex
                                  : '#0B111B',
                            }}
                          >
                            {stat.value}
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-[10px] font-semibold tracking-wider text-slate-500 sm:text-[11px]">
                            {stat.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={scrollToMobilePreview}
                      className="inline-flex items-center gap-2 self-start font-mono-tabular text-xs font-semibold text-slate-600 transition-colors hover:text-[#0B111B] sm:self-auto whitespace-nowrap shrink-0"
                    >
                      <span>Gulir ke bawah</span>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Final Section Bottom Stats (Desktop & Landscape Tablet) & Footer Strip */}
                {isFinal && (
                  <div className="tweb:pointer-events-auto lg:pointer-events-auto mt-6 sm:mt-8 tweb:mt-4 lg:mt-6">
                    <div className="hidden tweb:flex lg:flex max-w-[380px] lg:max-w-[440px] xl:max-w-[540px] 2xl:max-w-[620px] flex-wrap items-start gap-7 pb-4 lg:gap-8 lg:pb-5 xl:gap-10">
                      {section.stats.map((stat, sIdx) => (
                        <div key={stat.label}>
                          <div
                            className="font-display text-2xl lg:text-3xl xl:text-4xl font-extrabold italic tracking-tight tabular-nums"
                            style={{
                              color: sIdx === 0 ? activeFinish.textHex : '#0B111B',
                            }}
                          >
                            {stat.value}
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-[11px] font-semibold tracking-wider text-slate-500">
                            {stat.label}
                          </div>
                        </div>
                      ))}
                    </div>

                    <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-900/10 pt-4 sm:pt-5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 sm:gap-x-4">
                        <span>© 2026 Qilo POS</span>
                        <span aria-hidden="true">·</span>
                        <a
                          href={QILO_SITE_CONFIG.dashboardUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-slate-700 transition-colors hover:text-[#0B111B]"
                        >
                          <span>Dashboard</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        <span aria-hidden="true">·</span>
                        <a
                          href={`mailto:${QILO_SITE_CONFIG.supportEmail}`}
                          className="font-medium text-slate-700 transition-colors hover:text-[#0B111B]"
                        >
                          Hubungi kami
                        </a>
                      </div>
                    </footer>
                  </div>
                )}
              </div>

              {/* Mobile (< 768px) Single Interactive 3D Phone Showcase below Hero fold */}
              {isHero && !isDesktop && !isTablet && (
                <div
                  id="mobile-preview"
                  className="mx-auto w-full max-w-[1520px] px-4 pt-3 pb-3 sm:px-6 sm:pt-4 sm:pb-4"
                >
                  <QiloMobilePhonePreview
                    activeFinish={activeFinish}
                    reducedMotion={reducedMotion}
                  />
                </div>
              )}
            </section>
          );
        })}
      </main>

      {/* Interactive POS Demo & Activation Drawer */}
      <QiloDemoDrawer
        open={drawerOpen}
        initialTab="pos"
        selectedFinish={selectedFinishId}
        onSelectFinish={setSelectedFinishId}
        selectedPlanId={selectedPlanId}
        onSelectPlanId={setSelectedPlanId}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
