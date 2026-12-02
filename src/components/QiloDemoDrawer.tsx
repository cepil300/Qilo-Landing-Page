import { Check, ExternalLink, Minus, Plus, Printer, QrCode, ShoppingBag, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { QILO_SITE_CONFIG } from '../config/siteConfig';
import {
  FINISH_OPTIONS,
  FinishId,
  POS_DEMO_ITEMS,
  PRICING_TIERS,
  PosDemoItem,
} from '../data/qiloSections';

interface QiloDemoDrawerProps {
  open: boolean;
  initialTab: 'pos' | 'order';
  selectedFinish: FinishId;
  onSelectFinish: (id: FinishId) => void;
  selectedPlanId: string;
  onSelectPlanId: (id: string) => void;
  onClose: () => void;
}

interface CartEntry {
  item: PosDemoItem;
  qty: number;
}

function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

export default function QiloDemoDrawer({
  open,
  initialTab,
  selectedFinish,
  onSelectFinish,
  selectedPlanId,
  onSelectPlanId,
  onClose,
}: QiloDemoDrawerProps) {
  const [tab, setTab] = useState<'pos' | 'order'>(initialTab);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open && !prevOpen) {
    setPrevOpen(true);
    setTab(initialTab);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  // Interactive POS simulator state
  const [cart, setCart] = useState<CartEntry[]>([
    { item: POS_DEMO_ITEMS[0], qty: 2 },
    { item: POS_DEMO_ITEMS[3], qty: 1 },
  ]);
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'cash'>('qris');
  const [receiptPaid, setReceiptPaid] = useState<{
    orderCode: string;
    total: number;
    method: 'qris' | 'cash';
    durationMs: number;
  } | null>(null);

  // Trial / Order form state
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState(false);

  const activeFinishObj = useMemo(
    () => FINISH_OPTIONS.find((f) => f.id === selectedFinish) ?? FINISH_OPTIONS[0],
    [selectedFinish]
  );

  const subtotal = useMemo(
    () => cart.reduce((acc, entry) => acc + entry.item.price * entry.qty, 0),
    [cart]
  );

  const addItem = (item: PosDemoItem) => {
    setReceiptPaid(null);
    setCart((prev) => {
      const existing = prev.find((e) => e.item.id === item.id);
      if (existing) {
        return prev.map((e) => (e.item.id === item.id ? { ...e, qty: e.qty + 1 } : e));
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setReceiptPaid(null);
    setCart((prev) =>
      prev
        .map((e) => (e.item.id === itemId ? { ...e, qty: e.qty + delta } : e))
        .filter((e) => e.qty > 0)
    );
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const randomCode = `QL-${Math.floor(1000 + Math.random() * 9000)}`;
    setReceiptPaid({
      orderCode: randomCode,
      total: subtotal,
      method: paymentMethod,
      durationMs: paymentMethod === 'qris' ? 410 : 280,
    });
  };

  const handleOrderSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedPhone = whatsapp.replace(/\D/g, '');
    if (businessName.trim().length < 2) {
      setFormError('Masukkan nama usaha Anda.');
      return;
    }
    if (ownerName.trim().length < 2) {
      setFormError('Masukkan nama lengkap penanggung jawab.');
      return;
    }
    if (cleanedPhone.length < 9) {
      setFormError('Nomor WhatsApp minimal 9 digit angka.');
      return;
    }
    setFormError('');
    setSubmittedOrder(true);
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Demo Kasir dan Pemesanan Qilo"
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/45"
    >
      <div className="relative flex h-[100dvh] w-full max-w-xl flex-col border-l border-slate-900/10 bg-white text-[#0B111B] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-900/10 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3">
            <span className="font-display text-2xl font-extrabold italic tracking-tight text-[#0B111B]">
              QILO<span style={{ color: activeFinishObj.textHex }}>.POS</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={QILO_SITE_CONFIG.backofficeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-900/12 bg-[#F6F8FB] px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-900/30 hover:text-[#0B111B] sm:px-3 sm:text-xs whitespace-nowrap"
            >
              <span>Web Backoffice</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/12 text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0B111B] sm:h-10 sm:w-10 focus-visible:outline-2 focus-visible:outline-[#0B111B]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Segmented Tab Switcher */}
        <div className="border-b border-slate-900/10 px-4 py-3 sm:px-6">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#EEF2F7] p-1">
            <button
              type="button"
              onClick={() => setTab('pos')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'pos' ? 'text-[#041E14] shadow-xs' : 'text-slate-600 hover:text-[#0B111B]'
              }`}
              style={tab === 'pos' ? { backgroundColor: activeFinishObj.hex } : undefined}
            >
              <QrCode className="h-4 w-4" />
              <span>Simulasi Kasir</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('order')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'order' ? 'text-[#041E14] shadow-xs' : 'text-slate-600 hover:text-[#0B111B]'
              }`}
              style={tab === 'order' ? { backgroundColor: activeFinishObj.hex } : undefined}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Aktifkan Qilo</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {tab === 'pos' ? (
            <div className="space-y-5 sm:space-y-6">
              <div>
                <p className="text-xs font-medium text-slate-600">
                  Ketuk menu untuk mencoba kecepatan alur kasir aplikasi Qilo POS.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {POS_DEMO_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addItem(item)}
                      className="flex flex-col items-start justify-between rounded-xl border border-slate-900/10 bg-[#F6F8FB] p-3 text-left transition-colors hover:border-slate-900/30 hover:bg-slate-100 sm:p-3.5"
                    >
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.category} · {item.sku}
                      </span>
                      <span className="mt-1 text-[13px] font-semibold leading-snug text-[#0B111B] sm:text-sm">
                        {item.name}
                      </span>
                      <span
                        className="mt-2 font-mono-tabular text-xs font-bold sm:text-sm"
                        style={{ color: activeFinishObj.textHex }}
                      >
                        {formatRupiah(item.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Order Cart */}
              <div className="rounded-xl border border-slate-900/10 bg-[#F6F8FB] p-4">
                <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
                  <span className="text-sm font-semibold text-[#0B111B]">Pesanan Aktif</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCart([]);
                      setReceiptPaid(null);
                    }}
                    className="text-xs font-medium text-slate-500 transition-colors hover:text-[#0B111B]"
                  >
                    Kosongkan
                  </button>
                </div>

                {cart.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Belum ada item dipilih. Ketuk menu di atas untuk menambahkan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-900/8">
                    {cart.map(({ item, qty }) => (
                      <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#0B111B]">{item.name}</p>
                          <p className="font-mono-tabular text-xs text-slate-500">
                            {formatRupiah(item.price)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            aria-label={`Kurangi ${item.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-900/10 bg-white text-slate-700 hover:bg-slate-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono-tabular text-sm font-semibold text-[#0B111B]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            aria-label={`Tambah ${item.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-900/10 bg-white text-slate-700 hover:bg-slate-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Payment Method */}
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-900/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('qris')}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      paymentMethod === 'qris'
                        ? 'bg-white shadow-xs'
                        : 'border-slate-900/10 text-slate-600 hover:border-slate-900/25'
                    }`}
                    style={
                      paymentMethod === 'qris'
                        ? {
                            borderColor: activeFinishObj.textHex,
                            color: activeFinishObj.textHex,
                          }
                        : undefined
                    }
                  >
                    QRIS Toko
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      paymentMethod === 'cash'
                        ? 'bg-white shadow-xs'
                        : 'border-slate-900/10 text-slate-600 hover:border-slate-900/25'
                    }`}
                    style={
                      paymentMethod === 'cash'
                        ? {
                            borderColor: activeFinishObj.textHex,
                            color: activeFinishObj.textHex,
                          }
                        : undefined
                    }
                  >
                    Tunai
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Total Tagihan</span>
                  <span className="font-mono-tabular text-xl font-bold text-[#0B111B]">
                    {formatRupiah(subtotal)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={handleCheckout}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-[#041E14] shadow-sm transition-transform active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ backgroundColor: activeFinishObj.hex }}
                >
                  <Printer className="h-4 w-4" />
                  <span>Proses Bayar &amp; Cetak Struk</span>
                </button>
              </div>

              {/* Instant Simulated Receipt Confirmation */}
              {receiptPaid && (
                <div
                  className="rounded-xl border bg-emerald-50/70 p-4"
                  style={{ borderColor: `${activeFinishObj.textHex}55` }}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className="flex items-center gap-2 text-sm font-bold"
                      style={{ color: activeFinishObj.textHex }}
                    >
                      <Check className="h-4 w-4" />
                      <span>Pembayaran Lunas ({receiptPaid.orderCode})</span>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-slate-600">
                      {receiptPaid.durationMs} ms
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700">
                    Metode {receiptPaid.method === 'qris' ? 'QRIS Toko' : 'Tunai'} sebesar{' '}
                    <span className="font-mono-tabular font-semibold text-[#0B111B]">
                      {formatRupiah(receiptPaid.total)}
                    </span>{' '}
                    tercatat ke shift aktif dan stok gramasi resep otomatis terpotong.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5 sm:space-y-6">
              {/* Theme Picker */}
              <div>
                <p className="text-xs font-semibold text-slate-700">Tema Aksen Aplikasi Qilo</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2 sm:gap-3">
                  {FINISH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectFinish(opt.id)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        selectedFinish === opt.id
                          ? 'bg-[#0B111B] text-white'
                          : 'border-slate-900/12 bg-[#F6F8FB] text-slate-700 hover:border-slate-900/30'
                      }`}
                      style={selectedFinish === opt.id ? { borderColor: opt.textHex } : undefined}
                    >
                      <span className={`h-3 w-3 rounded-full ${opt.swatchClass}`} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Plan Selector */}
              <div>
                <p className="text-xs font-semibold text-slate-700">Paket Qilo</p>
                <div className="mt-2.5 grid gap-3">
                  {PRICING_TIERS.map((tier) => {
                    const active = tier.id === selectedPlanId;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => onSelectPlanId(tier.id)}
                        className={`rounded-xl border p-4 text-left transition-colors ${
                          active
                            ? 'bg-white shadow-sm'
                            : 'border-slate-900/10 bg-[#F6F8FB] hover:border-slate-900/25'
                        }`}
                        style={active ? { borderColor: activeFinishObj.textHex } : undefined}
                      >
                        <div className="flex items-baseline justify-between gap-4">
                          <span className="text-sm font-bold text-[#0B111B]">{tier.name}</span>
                          <span
                            className="font-mono-tabular text-sm font-bold shrink-0"
                            style={{ color: activeFinishObj.textHex }}
                          >
                            {tier.monthlyPrice}
                            <span className="text-xs font-normal text-slate-500"> / bln</span>
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{tier.hardwareNote}</p>
                        <ul className="mt-2.5 space-y-1">
                          {tier.highlights.map((item) => (
                            <li key={item} className="flex items-center gap-2 text-xs text-slate-700">
                              <Check
                                className="h-3.5 w-3.5 shrink-0"
                                style={{ color: activeFinishObj.textHex }}
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </button>
                    );
                  })}
                </div>
              </div>

              {submittedOrder ? (
                <div
                  className="rounded-xl border bg-emerald-50/70 p-5"
                  style={{ borderColor: `${activeFinishObj.textHex}66` }}
                >
                  <div
                    className="flex items-center gap-2 text-base font-bold"
                    style={{ color: activeFinishObj.textHex }}
                  >
                    <Check className="h-5 w-5" />
                    <span>Permintaan Demo &amp; Aktivasi Diterima</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">
                    Tim Qilo akan menghubungi <strong className="text-[#0B111B]">{ownerName}</strong> di{' '}
                    <span className="font-mono-tabular font-semibold text-[#0B111B]">{whatsapp}</span>{' '}
                    untuk aktivasi uji coba 14 hari usaha{' '}
                    <strong className="text-[#0B111B]">{businessName}</strong>.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <a
                      href={QILO_SITE_CONFIG.backofficeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-[#041E14] shadow-xs transition-transform hover:scale-[1.02] whitespace-nowrap"
                      style={{ backgroundColor: activeFinishObj.hex }}
                    >
                      <span>Buka Web Backoffice</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedOrder(false);
                        setBusinessName('');
                        setOwnerName('');
                        setWhatsapp('');
                      }}
                      className="text-xs font-semibold underline-offset-4 hover:underline"
                      style={{ color: activeFinishObj.textHex }}
                    >
                      Daftarkan outlet lain
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleOrderSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="qilo-business"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Nama Usaha / Outlet
                    </label>
                    <input
                      id="qilo-business"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Contoh: Kopi Senja Menteng"
                      className="mt-1.5 w-full rounded-lg border border-slate-900/15 bg-[#F6F8FB] px-3.5 py-2.5 text-sm text-[#0B111B] placeholder:text-slate-400 focus:border-[#047857] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="qilo-owner"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Nama Pemilik
                      </label>
                      <input
                        id="qilo-owner"
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Nama lengkap"
                        className="mt-1.5 w-full rounded-lg border border-slate-900/15 bg-[#F6F8FB] px-3.5 py-2.5 text-sm text-[#0B111B] placeholder:text-slate-400 focus:border-[#047857] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="qilo-wa"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Nomor WhatsApp
                      </label>
                      <input
                        id="qilo-wa"
                        type="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="0812xxxxxxxx"
                        className="mt-1.5 w-full rounded-lg border border-slate-900/15 bg-[#F6F8FB] px-3.5 py-2.5 text-sm text-[#0B111B] placeholder:text-slate-400 focus:border-[#047857] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-rose-600">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full rounded-full px-6 py-3.5 text-sm font-bold text-[#041E14] shadow-sm transition-transform hover:brightness-105 active:scale-[0.99]"
                    style={{ backgroundColor: activeFinishObj.hex }}
                  >
                    Mulai Coba Gratis 14 Hari
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
