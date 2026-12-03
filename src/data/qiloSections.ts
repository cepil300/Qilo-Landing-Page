export type FinishId = 'mint' | 'cobalt' | 'amber';

export interface FinishOption {
  id: FinishId;
  label: string;
  hex: string;
  textHex: string;
  swatchClass: string;
  tagline: string;
}

export const FINISH_OPTIONS: FinishOption[] = [
  {
    id: 'mint',
    label: 'Qilo Mint',
    hex: '#1CE388',
    textHex: '#047857',
    swatchClass: 'bg-[#1CE388]',
    tagline: 'Tema Qilo Mint (Standar Fintech POS)',
  },
  {
    id: 'cobalt',
    label: 'Sky Cobalt',
    hex: '#38BDF8',
    textHex: '#0369A1',
    swatchClass: 'bg-[#38BDF8]',
    tagline: 'Tema Sky Cobalt (Retail Modern)',
  },
  {
    id: 'amber',
    label: 'Cafe Amber',
    hex: '#F59E0B',
    textHex: '#B45309',
    swatchClass: 'bg-[#F59E0B]',
    tagline: 'Tema Warm Amber (Kafe & Bakery)',
  },
];

export interface SectionStat {
  value: string;
  label: string;
}

export interface QiloSectionData {
  id: string;
  navLabel?: string;
  kicker: string;
  headline: string;
  description: string;
  alignment: 'left' | 'right';
  stats: SectionStat[];
  pose: {
    x: number;
    y: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    scale: number;
  };
}

export const QILO_SECTIONS: QiloSectionData[] = [
  {
    id: 'hero',
    kicker: 'APLIKASI KASIR QILO POS',
    headline: 'BISNIS NAIK LEVEL MULAI DI SINI.',
    description:
      'Qilo adalah aplikasi POS & kasir gratis untuk usaha Anda. Transaksi tetap jalan tanpa sinyal, sinkronisasi cloud otomatis, potong stok gramasi resep, dan pantau laba bersih di Web Dashboard.',
    alignment: 'left',
    stats: [
      { value: 'OFFLINE-FIRST', label: 'SIAP TANPA SINYAL' },
      { value: 'OTOMATIS', label: 'POTONG STOK RESEP' },
      { value: 'REAL-TIME', label: 'HPP & LABA BERSIH' },
      { value: 'CLOUD SYNC', label: 'WEB BACKOFFICE' },
    ],
    pose: {
      x: 1,
      y: -0.36,
      rotX: -0.12,
      rotY: -0.44,
      rotZ: 0.14,
      scale: 1.08,
    },
  },
  {
    id: 'kecepatan',
    navLabel: 'Kecepatan',
    kicker: '01 - KASIR KILAT',
    headline: 'CHECKOUT TANPA JEDA.',
    description:
      'Antarmuka adaptif portrait & landscape satu sentuhan untuk pilih menu, varian, add-on, simpan pesanan (Hold Order), hingga cetak struk thermal Bluetooth seketika.',
    alignment: 'left',
    stats: [
      { value: 'ADAPTIF', label: 'PORTRAIT & LANDSCAPE' },
      { value: 'HOLD ORDER', label: 'SIMPAN OPEN BILL' },
    ],
    pose: {
      x: 1,
      y: -0.54,
      rotX: -0.05,
      rotY: -0.18,
      rotZ: 0.02,
      scale: 1.18,
    },
  },
  {
    id: 'offline',
    navLabel: 'Offline',
    kicker: '02 - ARSITEKTUR OFFLINE-FIRST',
    headline: 'TETAP JALAN TANPA SINYAL.',
    description:
      'Database lokal Room menjaga kasir tetap beroperasi saat internet mati, lalu otomatis menyinkronkan data transaksi dan shift ke Cloud saat kembali online.',
    alignment: 'right',
    stats: [
      { value: 'OFFLINE-FIRST', label: 'DATABASE LOKAL ROOM' },
      { value: 'AUTO-SYNC', label: 'CLOUD & BACKUP LOKAL' },
    ],
    pose: {
      x: -1,
      y: -0.56,
      rotX: 0.04,
      rotY: 0.72,
      rotZ: -0.04,
      scale: 1.2,
    },
  },
  {
    id: 'pembayaran',
    navLabel: 'Pembayaran',
    kicker: '03 - PEMBAYARAN & SHIFT',
    headline: 'TUNAI & QRIS LANGSUNG REKAP.',
    description:
      'Generate QRIS dinamis sesuai nominal tagihan langsung di layar kasir atau hitung kembalian tunai otomatis. Setiap transaksi langsung tercatat ke laporan buka-tutup shift.',
    alignment: 'left',
    stats: [
      { value: 'QRIS DINAMIS', label: 'NOMINAL OTOMATIS' },
      { value: 'TUTUP SHIFT', label: 'DETEKSI SELISIH KAS' },
    ],
    pose: {
      x: 1,
      y: -0.5,
      rotX: 0.16,
      rotY: -0.44,
      rotZ: -0.05,
      scale: 1.16,
    },
  },
  {
    id: 'inventori',
    navLabel: 'Stok & Laba',
    kicker: '04 - STOK & LABA',
    headline: 'STOK PRESISI. LABA TERKENDALI.',
    description:
      'Potong takaran gramasi bahan baku otomatis per resep terjual, catat barang rusak (Waste Log), dan pantau HPP serta laba bersih lewat Web Backoffice.',
    alignment: 'right',
    stats: [
      { value: 'GRAMASI', label: 'POTONG STOK RESEP' },
      { value: 'REAL-TIME', label: 'HPP & LABA BERSIH' },
    ],
    pose: {
      x: -1,
      y: -0.5,
      rotX: -0.06,
      rotY: 0.28,
      rotZ: 0.04,
      scale: 1.16,
    },
  },
  {
    id: 'harga',
    navLabel: 'Harga',
    kicker: 'AKSES AWAL',
    headline: 'MULAI GRATIS SEKARANG.',
    description:
      'Nikmati seluruh fitur sekarang tanpa biaya: kasir offline-first dengan auto-sync, potong stok gramasi otomatis, Waste Log, kas kecil, hingga laporan laba bersih di Web Dashboard.',
    alignment: 'left',
    stats: [
      { value: 'RP 0K', label: 'QILO PRO BACKOFFICE' },
      { value: '0%', label: 'KOMISI PENJUALAN' },
      { value: 'GRATIS', label: 'Unduh' },
    ],
    pose: {
      x: 1,
      y: -1.18,
      rotX: -0.08,
      rotY: -0.36,
      rotZ: 0.06,
      scale: 1.4,
    },
  },
];

export interface PosDemoItem {
  id: string;
  name: string;
  category: 'Kopi' | 'Non-Kopi' | 'Pastry';
  price: number;
  sku: string;
}

export const POS_DEMO_ITEMS: PosDemoItem[] = [
  { id: 'kopi-aren', name: 'Kopi Susu Gula Aren', category: 'Kopi', price: 24000, sku: 'QL-01' },
  { id: 'americano', name: 'Iced Americano', category: 'Kopi', price: 18000, sku: 'QL-02' },
  { id: 'matcha', name: 'Uji Matcha Latte', category: 'Non-Kopi', price: 28000, sku: 'QL-03' },
  { id: 'croissant', name: 'Butter Croissant', category: 'Pastry', price: 22000, sku: 'QL-04' },
  { id: 'cinnamon', name: 'Cinnamon Roll', category: 'Pastry', price: 25000, sku: 'QL-05' },
  { id: 'chocolate', name: 'Dark Choco Signature', category: 'Non-Kopi', price: 26000, sku: 'QL-06' },
];

export interface PricingTier {
  id: string;
  name: string;
  monthlyPrice: string;
  hardwareNote: string;
  summary: string;
  highlights: string[];
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'starter',
    name: 'Qilo Starter',
    monthlyPrice: 'Rp 99.000',
    hardwareNote: 'Aplikasi Kasir Android · Offline-First · Cetak Bluetooth',
    summary: 'Cocok untuk toko retail, kedai kopi, dan usaha rintisan dengan kasir cepat, QRIS dinamis, dan cetak struk thermal.',
    highlights: [
      'Kasir cepat portrait & landscape, varian menu & add-on',
      'Hold Order (Open Bill) & cetak struk thermal Bluetooth',
      'QRIS dinamis sesuai nominal & rekap buka-tutup shift kasir',
    ],
  },
  {
    id: 'pro',
    name: 'Qilo Pro Backoffice',
    monthlyPrice: 'Rp 199.000',
    hardwareNote: 'Android POS + Web Backoffice · Resep & HPP Real-Time',
    summary: 'Paket lengkap dengan potong stok gramasi otomatis, Waste Log, kas kecil, dan laporan laba bersih di Web Backoffice.',
    highlights: [
      'Database lokal Room offline-first & auto-sync Cloud',
      'Potong stok resep gramasi otomatis & Waste Log',
      'Pantau HPP, kas kecil & laba bersih di Web Backoffice',
    ],
  },
];
