/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowDown, ArrowRight, ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import QiloDemoDrawer from './components/QiloDemoDrawer';
import QiloTerminalCanvas from './components/QiloTerminalCanvas';
import { QILO_SITE_CONFIG } from './config/siteConfig';
import {
  FINISH_OPTIONS,
  FinishId,
  PRICING_TIERS,
  QILO_SECTIONS,
} from './data/qiloSections';

export default function App() {
  const [activeSection, setActiveSection] = useState(0);
  const [selectedFinishId, setSelectedFinishId] = useState<FinishId>('mint');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('pro');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'pos' | 'order'>('pos');
  const [reducedMotion, setReducedMotion] = useState(false);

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
    const targetY = target.offsetTop;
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
    return () => {
      mq.removeEventListener('change', onChange);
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
        threshold: [0.25, 0.55],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Magnetic wheel & keyboard stepping on desktop (native touch scroll preserved on mobile)
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (drawerOpenRef.current) return;
      if (window.innerWidth < 1024) return;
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
    () => FINISH_OPTIONS.find((f) => f.id === selectedFinishId) ?? FINISH_OPTIONS[0],
    [selectedFinishId]
  );

  const activePlan = useMemo(
    () => PRICING_TIERS.find((p) => p.id === selectedPlanId) ?? PRICING_TIERS[1],
    [selectedPlanId]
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

  const openDrawer = (tab: 'pos' | 'order') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  return (
    <div className="relative min-h-screen bg-[#F6F8FB] bg-studio-grid text-[#0B111B]">
      {/* Dynamic Studio Stage Glow tracking the active 3D Galaxy S26 Ultra side */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-transform duration-700 ease-out"
        style={{
          background: `radial-gradient(640px circle at ${
            QILO_SECTIONS[activeSection]?.alignment === 'right' ? '28%' : '72%'
          } 48%, ${activeFinish.hex}22 0%, rgba(56,189,248,0.06) 44%, transparent 74%)`,
        }}
      />

      {/* Persistent Fixed 3D Hardware Stage */}
      <QiloTerminalCanvas
        activeSection={activeSection}
        activeFinish={activeFinish}
        reducedMotion={reducedMotion}
      />

      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-slate-900/10 bg-[#F6F8FB]/92">
        <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-4 px-5 py-3.5 sm:gap-8 sm:px-10 sm:py-4 lg:px-16">
          {/* Zone 1: Brand logo */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            className="flex items-center shrink-0"
          >
            <img
              src="/assets/aistudio/image_fbdcec10.png"
              alt="Qilo Kasir & POS"
              className="h-8 w-auto object-contain mix-blend-multiply sm:h-9"
            />
          </a>

          {/* Zone 2: 4–5 clean single-line text nav links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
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

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => openDrawer('pos')}
              className="rounded-full px-4 py-2 text-xs font-bold text-[#041E14] shadow-xs transition-transform hover:scale-[1.02] active:scale-[0.98] sm:px-5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0B111B]"
              style={{ backgroundColor: activeFinish.hex }}
            >
              Coba Kasir
            </button>
          </div>
        </div>
      </header>

      {/* Scrollytelling Sections Overlay */}
      <main className="relative z-20 pointer-events-none">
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
              className="relative flex min-h-[100svh] flex-col justify-end lg:h-screen lg:overflow-hidden lg:justify-center"
            >
              {/* Mobile contrast scrim keeping upper 3D iPhone clear and bottom copy solid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[66%] bg-gradient-to-t from-[#F6F8FB] via-[#F6F8FB]/96 via-65% to-transparent lg:hidden"
              />

              <div
                className={`relative mx-auto flex w-full max-w-[1520px] flex-col px-5 pb-6 pt-[43svh] sm:px-10 sm:pb-8 sm:pt-[44svh] lg:px-16 ${
                  isHero || isFinal
                    ? 'lg:h-full lg:justify-between lg:pt-20 lg:pb-6'
                    : 'lg:py-20'
                }`}
              >
                <div
                  className={`flex flex-col ${
                    isRightAligned ? 'lg:items-end' : 'lg:items-start'
                  }`}
                >
                  <div className="pointer-events-auto w-full max-w-[540px] xl:max-w-[620px]">
                    {/* Kicker */}
                    <p
                      className="font-mono-tabular text-[11px] font-bold tracking-wider sm:text-xs xl:text-sm"
                      style={{ color: activeFinish.textHex }}
                    >
                      {section.kicker}
                    </p>

                    {/* Display Headline */}
                    {isHero ? (
                      <h1 className="mt-2 font-display text-[clamp(2.4rem,9.5vw,3.5rem)] font-extrabold italic leading-[0.92] tracking-tight text-[#0B111B] [text-wrap:balance] lg:mt-2.5 lg:text-[clamp(3.1rem,5.6vw,6rem)]">
                        {section.headline}
                      </h1>
                    ) : (
                      <h2
                        className={`mt-2 font-display font-extrabold italic leading-[0.94] tracking-tight text-[#0B111B] [text-wrap:balance] lg:mt-2.5 ${
                          isFinal
                            ? 'text-[clamp(2rem,8vw,2.75rem)] lg:text-[clamp(2.5rem,4.3vw,4.5rem)]'
                            : 'text-[clamp(2.25rem,8.8vw,3.2rem)] lg:text-[clamp(2.85rem,5.2vw,5.4rem)]'
                        }`}
                      >
                        {section.headline}
                      </h2>
                    )}

                    {/* Description */}
                    <p
                      className={`max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base xl:text-[17px] ${
                        isFinal ? 'mt-2.5 lg:mt-3' : 'mt-3 lg:mt-5'
                      }`}
                    >
                      {section.description}
                    </p>

                    {/* Hero Action Buttons */}
                    {isHero && (
                      <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-3.5">
                        <button
                          type="button"
                          onClick={() => openDrawer('pos')}
                          className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold text-[#041E14] shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98] sm:px-6 sm:py-3.5 sm:text-sm whitespace-nowrap"
                          style={{ backgroundColor: activeFinish.hex }}
                        >
                          <span>Coba Demo Kasir</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollToSection(QILO_SECTIONS[1].id)}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-900/15 bg-white px-5 py-3 text-xs font-semibold text-[#0B111B] shadow-xs transition-colors hover:border-slate-900/35 sm:px-6 sm:py-3.5 sm:text-sm whitespace-nowrap"
                        >
                          <span>Lihat Fitur</span>
                        </button>
                      </div>
                    )}

                    {/* Final Section Configurator: Finish Swatches + Plan Toggle */}
                    {isFinal && (
                      <div className="mt-4 space-y-3.5 sm:mt-5 sm:space-y-4">
                        {/* Software Theme Swatches */}
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                            <span>Pilih tema aksen Qilo POS</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0B111B]">
                              {activeFinish.tagline}
                            </span>
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:mt-3 sm:gap-2.5">
                            {FINISH_OPTIONS.map((opt) => {
                              const active = opt.id === selectedFinishId;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setSelectedFinishId(opt.id)}
                                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:gap-2.5 sm:px-4 sm:py-2 whitespace-nowrap ${
                                    active
                                      ? 'border-slate-900 bg-[#0B111B] text-white'
                                      : 'border-slate-900/12 bg-white text-slate-700 hover:border-slate-900/30'
                                  }`}
                                >
                                  <span className={`h-3 w-3 rounded-full ${opt.swatchClass}`} />
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Plan Switcher — stacks cleanly on mobile, inline on sm+ */}
                        <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-900/10 bg-white p-1 shadow-xs sm:inline-flex sm:w-auto sm:rounded-lg">
                          {PRICING_TIERS.map((tier) => {
                            const active = tier.id === selectedPlanId;
                            return (
                              <button
                                key={tier.id}
                                type="button"
                                onClick={() => setSelectedPlanId(tier.id)}
                                className={`flex flex-col items-start rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors sm:flex-row sm:items-center sm:gap-1.5 sm:rounded-md sm:px-3.5 sm:whitespace-nowrap ${
                                  active
                                    ? 'bg-[#0B111B] text-white'
                                    : 'text-slate-600 hover:text-[#0B111B]'
                                }`}
                              >
                                <span className="leading-tight">{tier.name}</span>
                                <span className="hidden sm:inline" aria-hidden="true">
                                  ·
                                </span>
                                <span
                                  className={`font-mono-tabular text-[11px] sm:text-xs ${
                                    active ? 'text-slate-200' : 'text-slate-500'
                                  }`}
                                >
                                  {tier.monthlyPrice}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <p className="text-xs leading-relaxed text-slate-600">
                          {activePlan.summary}
                        </p>

                        <div>
                          <button
                            type="button"
                            onClick={() => openDrawer('order')}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-[#041E14] shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98] sm:w-auto sm:px-7 sm:py-3.5 whitespace-nowrap"
                            style={{ backgroundColor: activeFinish.hex }}
                          >
                            <span>Aktifkan {activePlan.name}</span>
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Section Metrics Strip (non-hero, non-final) */}
                    {!isHero && !isFinal && (
                      <div className="mt-5 flex flex-wrap items-start gap-6 border-t border-slate-900/10 pt-4 sm:mt-9 sm:gap-10 sm:pt-6">
                        {section.stats.map((stat) => (
                          <div key={stat.label}>
                            <div className="font-display text-[28px] font-extrabold italic tracking-tight text-[#0B111B] tabular-nums sm:text-4xl lg:text-5xl">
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
                </div>

                {/* Hero Bottom Telemetry & Scroll Prompt */}
                {isHero && (
                  <div className="pointer-events-auto mt-5 flex flex-col justify-between gap-4 border-t border-slate-900/10 pt-4 sm:mt-8 sm:flex-row sm:items-end sm:gap-6 sm:pt-5 lg:mt-6">
                    <div className="grid grid-cols-2 gap-x-5 gap-y-3 sm:flex sm:flex-wrap sm:gap-10">
                      {section.stats.map((stat, sIdx) => (
                        <div key={stat.label}>
                          <div
                            className="font-display text-2xl font-extrabold italic tracking-tight tabular-nums sm:text-4xl"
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
                      onClick={() => scrollToSection(QILO_SECTIONS[1].id)}
                      className="inline-flex items-center gap-2 self-start font-mono-tabular text-xs font-semibold text-slate-600 transition-colors hover:text-[#0B111B] sm:self-auto"
                    >
                      <span>Gulir ke bawah</span>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Final Section Footer Strip */}
                {isFinal && (
                  <footer className="pointer-events-auto mt-6 flex flex-col justify-between gap-5 border-t border-slate-900/10 pt-4 sm:mt-8 sm:flex-row sm:items-end sm:gap-6 sm:pt-5 lg:mt-6">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500 sm:gap-x-4">
                      <span>© 2026 Qilo Kasir</span>
                      <span aria-hidden="true">·</span>
                      <a
                        href={QILO_SITE_CONFIG.webUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-slate-700 transition-colors hover:text-[#0B111B]"
                      >
                        {QILO_SITE_CONFIG.domain}
                      </a>
                      <span aria-hidden="true">·</span>
                      <a
                        href={QILO_SITE_CONFIG.backofficeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-slate-700 transition-colors hover:text-[#0B111B]"
                      >
                        <span>Web Backoffice</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => openDrawer('pos')}
                        className="transition-colors hover:text-[#0B111B]"
                      >
                        Demo Interaktif
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => openDrawer('order')}
                        className="transition-colors hover:text-[#0B111B]"
                      >
                        Hubungi Sales
                      </button>
                    </div>

                    <div className="grid w-full grid-cols-3 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-8">
                      {section.stats.map((stat, sIdx) => (
                        <div key={stat.label}>
                          <div
                            className="font-display text-2xl font-extrabold italic tracking-tight tabular-nums sm:text-3xl"
                            style={{
                              color: sIdx === 0 ? activeFinish.textHex : '#0B111B',
                            }}
                          >
                            {sIdx === 0
                              ? activePlan.monthlyPrice.replace('.000', 'K').toUpperCase()
                              : stat.value}
                          </div>
                          <div className="mt-0.5 font-mono-tabular text-[10px] font-semibold tracking-wider text-slate-500 sm:text-[11px]">
                            {sIdx === 0 ? activePlan.name.toUpperCase() : stat.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </footer>
                )}
              </div>
            </section>
          );
        })}
      </main>

      {/* Interactive POS Demo & Activation Drawer */}
      <QiloDemoDrawer
        open={drawerOpen}
        initialTab={drawerTab}
        selectedFinish={selectedFinishId}
        onSelectFinish={setSelectedFinishId}
        selectedPlanId={selectedPlanId}
        onSelectPlanId={setSelectedPlanId}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
