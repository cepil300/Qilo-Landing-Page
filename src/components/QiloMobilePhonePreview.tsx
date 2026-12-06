import { useState } from 'react';
import { FinishOption } from '../data/qiloSections';
import QiloTerminalCanvas from './QiloTerminalCanvas';

interface QiloMobilePhonePreviewProps {
  activeFinish: FinishOption;
  reducedMotion: boolean;
}

const PREVIEW_TABS = [
  { label: 'Kasir', index: 0 },
  { label: 'Menu', index: 1 },
  { label: 'Laba', index: 2 },
  { label: 'QRIS', index: 3 },
  { label: 'Sistem', index: 4 },
] as const;

export default function QiloMobilePhonePreview({
  activeFinish,
  reducedMotion,
}: QiloMobilePhonePreviewProps) {
  const [previewIdx, setPreviewIdx] = useState<number>(0);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-900/10 bg-white/85 px-4 pb-4 pt-4 shadow-xs md:px-3.5 md:pb-3.5 md:pt-3.5 tweb:hidden lg:hidden">
      {/* Interactive Screen Switcher */}
      <div
        role="tablist"
        aria-label="Pratinjau layar aplikasi Qilo POS"
        className="mx-auto mb-2 grid max-w-[340px] grid-cols-5 gap-1 rounded-xl bg-[#EEF2F7] p-1 md:mb-2"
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
              className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors md:text-[10px] ${
                isActive ? 'text-[#082F49] shadow-xs' : 'text-slate-600 hover:text-[#0B111B]'
              }`}
              style={isActive ? { backgroundColor: activeFinish.hex } : undefined}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Interactive 3D Galaxy S26 Ultra Stage (touch/drag to rotate like PC) */}
      <div className="relative mx-auto flex flex-col items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          style={{ backgroundColor: `${activeFinish.hex}33` }}
        />

        <div className="relative z-10 w-full">
          <QiloTerminalCanvas
            embedded
            activeSection={previewIdx}
            activeFinish={activeFinish}
            reducedMotion={reducedMotion}
          />
        </div>

        <p className="mt-1 font-mono-tabular text-[10px] font-medium tracking-wider text-slate-400">
          Geser ponsel untuk putar 3D
        </p>
      </div>
    </div>
  );
}
