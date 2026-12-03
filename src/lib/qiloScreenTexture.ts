/**
 * Procedural 2D canvas & screenshot renderer for the Dynamic AMOLED 2X Qilo POS screen.
 * Canvas resolution: 512 x 1060 (edge-to-edge Galaxy S26 Ultra aspect with centered Infinity-O punch-hole clearance).
 */

const SECTION_HEADERS = [
  'SHIFT AKTIF',
  'MENU & ADD-ON',
  'LABA BERSIH HARI INI',
  'PEMBAYARAN',
  'SISTEM & SYNC',
  'WEB BACKOFFICE',
];

const SECTION_SCREENSHOTS: Partial<Record<number, string>> = {
  0: `${import.meta.env.BASE_URL}assets/aistudio/image_fda0f912.png`,
  1: `${import.meta.env.BASE_URL}assets/aistudio/2_99f267c0.jpeg`,
  2: `${import.meta.env.BASE_URL}assets/aistudio/5_ce416043.jpeg`,
  3: `${import.meta.env.BASE_URL}assets/aistudio/4_a09b4223.jpeg`,
  4: `${import.meta.env.BASE_URL}assets/aistudio/3_ef53d33d.jpeg`,
  5: `${import.meta.env.BASE_URL}assets/aistudio/image_fda0f912.png`,
};

type AssetEntry = {
  img: HTMLImageElement;
  status: 'loading' | 'loaded' | 'error';
};

const assetCache = new Map<string, AssetEntry>();
const assetListeners = new Set<() => void>();

export function subscribeScreenAssets(listener: () => void): () => void {
  assetListeners.add(listener);
  return () => {
    assetListeners.delete(listener);
  };
}

function getScreenAsset(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let entry = assetCache.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, status: 'loading' };
    assetCache.set(src, entry);
    img.onload = () => {
      entry!.status = 'loaded';
      assetListeners.forEach((fn) => fn());
    };
    img.onerror = () => {
      entry!.status = 'error';
    };
    img.src = src;
  }
  return entry.status === 'loaded' && entry.img.naturalWidth > 0 ? entry.img : null;
}

if (typeof Image !== 'undefined') {
  Object.values(SECTION_SCREENSHOTS).forEach((src) => {
    if (src) getScreenAsset(src);
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  ctx.restore();
}

export function hasScreenScreenshot(sectionIndex: number): boolean {
  const src = SECTION_SCREENSHOTS[sectionIndex];
  return Boolean(src && getScreenAsset(src));
}

export function drawQiloScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sectionIndex: number,
  accentHex: string,
  elapsed: number
) {
  const screenshotSrc = SECTION_SCREENSHOTS[sectionIndex];
  if (screenshotSrc) {
    const screenshotImg = getScreenAsset(screenshotSrc);
    if (screenshotImg) {
      drawImageCover(ctx, screenshotImg, w, h);
      return;
    }
  }

  // Deep OLED Qilo dark canvas
  ctx.fillStyle = '#070A0F';
  ctx.fillRect(0, 0, w, h);

  // One UI Status Bar (flanking the centered Infinity-O punch-hole camera)
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('20:33', 32, 42);

  // Signal + 5G + Battery on right
  ctx.textAlign = 'right';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText('5G', w - 76, 41);

  // Battery icon
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  roundRect(ctx, w - 64, 27, 34, 17, 4);
  ctx.stroke();
  ctx.fillStyle = accentHex;
  roundRect(ctx, w - 61, 30, 24, 11, 2);
  ctx.fill();

  // App sub-header below status bar
  const headerSuffix = SECTION_HEADERS[sectionIndex] ?? 'QILO POS';
  ctx.fillStyle = accentHex;
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('QILO POS', 32, 102);

  const qiloWidth = ctx.measureText('QILO POS').width;
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText(` | ${headerSuffix}`, 32 + qiloWidth, 102);

  // Subtle inner grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < w; gx += 54) {
    ctx.beginPath();
    ctx.moveTo(gx, 130);
    ctx.lineTo(gx, h - 50);
    ctx.stroke();
  }
  for (let gy = 140; gy < h - 40; gy += 54) {
    ctx.beginPath();
    ctx.moveTo(24, gy);
    ctx.lineTo(w - 24, gy);
    ctx.stroke();
  }

  if (sectionIndex === 0) {
    // HERO: SIAP TRANSAKSI · RP 51.000
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 66px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SIAP TRANSAKSI', w / 2, 245);

    ctx.fillStyle = accentHex;
    ctx.font = '700 58px "JetBrains Mono", monospace';
    ctx.fillText('RP 51.000', w / 2, 336);

    // Order summary card
    ctx.fillStyle = '#12161C';
    roundRect(ctx, 32, 415, w - 64, 290, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const lines = [
      ['2x Kopi Susu Aren', 'Rp 48.000'],
      ['Add-On: Ekstra Shot', 'Rp 3.000'],
      ['Pajak & Service (0%)', 'Rp 0'],
    ];
    ctx.textAlign = 'left';
    lines.forEach(([item, price], idx) => {
      const y = 492 + idx * 72;
      ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = idx === 1 ? accentHex : idx === 2 ? '#64748B' : '#E2E8F0';
      ctx.fillText(item, 56, y);
      ctx.textAlign = 'right';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(price, w - 56, y);
      ctx.textAlign = 'left';
    });

    // Bottom primary CTA pill button inside device UI
    ctx.fillStyle = accentHex;
    roundRect(ctx, 32, 795, w - 64, 92, 46);
    ctx.fill();
    ctx.fillStyle = '#07090C';
    ctx.font = '800 32px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BAYAR TUNAI / QRIS', w / 2, 853);
  } else if (sectionIndex === 1) {
    // SECTION 01: KASIR KILAT (MENU & ADD-ON + HOLD ORDER + BLUETOOTH PRINT)
    const items = [
      { name: 'KOPI AREN', price: '24K', active: true },
      { name: 'AMERICANO', price: '18K', active: false },
      { name: 'MATCHA LATTE', price: '28K', active: false },
      { name: 'CROISSANT', price: '22K', active: true },
    ];
    items.forEach((item, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 32 + col * 228;
      const by = 165 + row * 168;
      ctx.fillStyle = item.active ? hexToRgba(accentHex, 0.16) : '#11161E';
      roundRect(ctx, bx, by, 214, 148, 22);
      ctx.fill();
      ctx.strokeStyle = item.active ? accentHex : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = item.active ? 2.5 : 1;
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 26px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, bx + 20, by + 54);
      ctx.fillStyle = accentHex;
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(item.price, bx + 20, by + 110);
    });

    // Add-on & Hold Order (Open Bill) panel
    ctx.fillStyle = '#12161C';
    roundRect(ctx, 32, 525, w - 64, 240, 24);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = accentHex;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('VARIAN & ADD-ON AKTIF', 56, 575);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('+ Ekstra Shot Espresso', 56, 622);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Catatan: Less Ice · Gula Terpisah', 56, 658);

    // Hold Order pill inside card
    ctx.fillStyle = hexToRgba(accentHex, 0.14);
    roundRect(ctx, 56, 686, w - 112, 52, 14);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'center';
    ctx.font = '700 19px "JetBrains Mono", monospace';
    ctx.fillText('HOLD ORDER (OPEN BILL)', w / 2, 719);

    // Status Bawah
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'center';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('+ ADD-ON & CATATAN • CETAK BLUETOOTH', w / 2, 862);
  } else if (sectionIndex === 4) {
    // SECTION 04: ARSITEKTUR SISTEM (OFFLINE-FIRST & ROOM DB)
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 112px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OFFLINE', w / 2, 275);

    ctx.fillStyle = '#12161C';
    roundRect(ctx, 36, 345, w - 72, 260, 26);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = '700 84px "JetBrains Mono", monospace';
    ctx.fillText('148', w / 2, 468);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('TRANSAKSI TERSIMPAN LOKAL', w / 2, 542);

    // Status Bawah
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('DATABASE LOKAL ROOM AKTIF', w / 2, 725);
    ctx.fillStyle = accentHex;
    ctx.fillText('SINKRONISASI CLOUD SAAT ONLINE', w / 2, 780);
  } else if (sectionIndex === 3) {
    // SECTION 03: PEMBAYARAN & SHIFT (QRIS DINAMIS)
    ctx.fillStyle = accentHex;
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCAN QRIS DINAMIS', w / 2, 175);

    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, w / 2 - 155, 220, 310, 310, 26);
    ctx.fill();

    // Dynamic QRIS matrix
    ctx.fillStyle = '#07090C';
    const cell = 13;
    const startX = w / 2 - 124;
    const startY = 251;
    for (let r = 0; r < 19; r++) {
      for (let c = 0; c < 19; c++) {
        const isCorner =
          (r < 5 && c < 5) || (r < 5 && c > 13) || (r > 13 && c < 5);
        const hash = Math.sin(r * 19.3 + c * 7.1) * 43758.5453;
        const fill = isCorner || hash - Math.floor(hash) > 0.48;
        if (fill) {
          ctx.fillRect(startX + c * cell, startY + r * cell, cell - 1, cell - 1);
        }
      }
    }

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 50px "JetBrains Mono", monospace';
    ctx.fillText('RP 72.000', w / 2, 622);

    const pulse = 0.6 + 0.4 * Math.sin(elapsed * 3.2);
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(w / 2, 735, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = accentHex;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('TUNAI & QRIS • OTOMATIS MASUK SHIFT', w / 2, 835);
  } else if (sectionIndex === 2) {
    // SECTION 02: STOK & LABA REAL-TIME
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 52px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('RP 3.450.000', 34, 215);

    ctx.fillStyle = accentHex;
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText('OMZET DIKURANGI HPP, KAS KECIL & WASTE', 34, 260);

    const heights = [140, 205, 165, 255, 225, 310, 275];
    const days = ['SN', 'SL', 'RB', 'KM', 'JM', 'SB', 'MG'];
    heights.forEach((bh, idx) => {
      const bx = 42 + idx * 62;
      const by = 640 - bh;
      ctx.fillStyle = idx === 5 ? accentHex : '#1E242D';
      roundRect(ctx, bx, by, 42, bh, 10);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(days[idx], bx + 21, 676);
    });

    ctx.fillStyle = '#12161C';
    roundRect(ctx, 32, 730, w - 64, 155, 22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = accentHex;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('POTONG STOK RESEP OTOMATIS', 56, 788);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Biji Kopi Arabika: 4.2 kg tersisa', 56, 835);
  } else {
    // SECTION 5: Qilo Akses Gratis & Dashboard Screen
    ctx.fillStyle = accentHex;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AKSES PENUH • TANPA BIAYA', w / 2, 195);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 138px "Barlow Condensed", sans-serif';
    ctx.fillText('QILO', w / 2, 365);

    ctx.fillStyle = accentHex;
    roundRect(ctx, w / 2 - 110, 405, 220, 7, 3.5);
    ctx.fill();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText('OFFLINE-FIRST · CLOUD SYNC', w / 2, 475);

    ctx.fillStyle = '#12161C';
    roundRect(ctx, 44, 540, w - 88, 125, 24);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText('GRATIS · AKTIF 5 MENIT', w / 2, 612);
  }

  // Home Indicator Bar at bottom center
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  roundRect(ctx, w / 2 - 84, h - 30, 168, 8, 4);
  ctx.fill();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 34;
  const g = parseInt(clean.slice(2, 4), 16) || 229;
  const b = parseInt(clean.slice(4, 6), 16) || 138;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
