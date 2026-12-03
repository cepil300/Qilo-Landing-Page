import { useEffect, useRef, useState } from 'react';
import { FinishOption } from '../data/qiloSections';
import { drawQiloScreen } from '../lib/qiloScreenTexture';

interface QiloMobilePhonePreviewProps {
  activeFinish: FinishOption;
  reducedMotion: boolean;
}

const PREVIEW_TABS = [
  { label: 'Kasir', index: 0 },
  { label: 'Menu', index: 1 },
  { label: 'Offline', index: 2 },
  { label: 'QRIS', index: 3 },
  { label: 'Laba', index: 4 },
] as const;

export default function QiloMobilePhonePreview({
  activeFinish,
  reducedMotion,
}: QiloMobilePhonePreviewProps) {
  const [previewIdx, setPreviewIdx] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isVisibleRef = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFrame = (elapsed: number) => {
      drawQiloScreen(ctx, 512, 1060, previewIdx, activeFinish.hex, elapsed);
    };

    renderFrame(0);

    if (reducedMotion || previewIdx !== 3) {
      return;
    }

    let rafId = 0;
    let lastDraw = 0;
    const startTime = performance.now();

    const observer = new IntersectionObserver(
      (entries) => {
        isVisibleRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const loop = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      if (isVisibleRef.current && elapsed - lastDraw > 0.07) {
        renderFrame(elapsed);
        lastDraw = elapsed;
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [previewIdx, activeFinish.hex, reducedMotion]);

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl border border-slate-900/10 bg-white/85 px-4 pb-5 pt-4 shadow-xs lg:hidden"
    >
      {/* Interactive Screen Switcher */}
      <div
        role="tablist"
        aria-label="Pratinjau layar aplikasi Qilo POS"
        className="mx-auto mb-4 grid max-w-[340px] grid-cols-5 gap-1 rounded-xl bg-[#EEF2F7] p-1"
      >
        {PREVIEW_TABS.map((tab) => {
          const isActive = previewIdx === tab.index;
          return (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setPreviewIdx(tab.index)}
              className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                isActive ? 'text-[#082F49] shadow-xs' : 'text-slate-600 hover:text-[#0B111B]'
              }`}
              style={isActive ? { backgroundColor: activeFinish.hex } : undefined}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Centered Galaxy S26 Ultra Live Frame */}
      <div className="relative mx-auto flex justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{ backgroundColor: `${activeFinish.hex}33` }}
        />

        <div
          className="relative w-[206px] sm:w-[232px] rounded-[26px] bg-gradient-to-b from-[#4E5663] via-[#2C313A] to-[#3B4048] p-[3px]"
          style={{
            boxShadow: `0 20px 40px -14px rgba(11,17,27,0.28), 0 0 0 2px ${activeFinish.hex}`,
          }}
        >
          <span
            aria-hidden="true"
            className="absolute -right-[4px] top-16 h-10 w-[3px] rounded-r-sm bg-[#4B525E]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-[4px] top-30 h-5 w-[3px] rounded-r-sm bg-[#4B525E]"
          />

          <div className="relative overflow-hidden rounded-[23px] bg-[#050608] p-[5px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[3px] z-20 h-[2px] w-9 -translate-x-1/2 rounded-full bg-[#1C2129]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[13px] z-20 h-2 w-2 -translate-x-1/2 rounded-full bg-[#020304] ring-1 ring-slate-700/80"
            >
              <div className="m-[2px] h-[4px] w-[4px] rounded-full bg-[#0C1B36]" />
            </div>

            <canvas
              ref={canvasRef}
              width={512}
              height={1060}
              aria-label="Pratinjau antarmuka Qilo POS di layar smartphone"
              className="block h-auto w-full rounded-[18px]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
