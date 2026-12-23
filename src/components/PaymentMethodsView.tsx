import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { isSafeLogoUrl } from './SchoolLogo';
import {
  PAYMENT_CATEGORIES,
  type PaymentCategory,
  type PaymentChannel,
} from '../lib/paymentMethods';
import type { AppView } from '../types';

interface PaymentMethodsViewProps {
  institutionName: string;
  channels: PaymentChannel[];
  isSuperAdmin: boolean;
  onSaveChannels: (next: PaymentChannel[]) => void;
  onResetChannels: () => void;
  onNavigate: (view: AppView) => void;
}

const CATEGORY_ICONS: Record<PaymentCategory, typeof Building2> = {
  'Transfer Bank': Building2,
  'Virtual Account': CreditCard,
  QRIS: QrCode,
};

interface ChannelFormState {
  id: string | null;
  category: PaymentCategory;
  name: string;
  provider: string;
  accountNumber: string;
  accountHolder: string;
  instructions: string;
  qrisImageUrl: string;
  isActive: boolean;
  isPrimary: boolean;
}

export function PaymentMethodsView({
  institutionName,
  channels,
  isSuperAdmin,
  onSaveChannels,
  onResetChannels,
  onNavigate,
}: PaymentMethodsViewProps) {
  const [filter, setFilter] = useState<'all' | PaymentCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [previewQris, setPreviewQris] = useState<PaymentChannel | null>(null);

  const [form, setForm] = useState<ChannelFormState>({
    id: null,
    category: 'Transfer Bank',
    name: '',
    provider: '',
    accountNumber: '',
    accountHolder: '',
    instructions: '',
    qrisImageUrl: '',
    isActive: true,
    isPrimary: false,
  });

  const visibleChannels = useMemo(() => {
    const base = isSuperAdmin ? channels : channels.filter((c) => c.isActive);
    if (filter === 'all') return base;
    return base.filter((c) => c.category === filter);
  }, [channels, filter, isSuperAdmin]);

  const counts = useMemo(() => {
    const active = channels.filter((c) => c.isActive);
    return {
      totalActive: active.length,
      bank: active.filter((c) => c.category === 'Transfer Bank').length,
      va: active.filter((c) => c.category === 'Virtual Account').length,
      qris: active.filter((c) => c.category === 'QRIS').length,
    };
  }, [channels]);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  };

  const openCreateForm = () => {
    setFormError(null);
    setForm({
      id: null,
      category: 'Transfer Bank',
      name: '',
      provider: '',
      accountNumber: '',
      accountHolder: `LKP ${institutionName}`,
      instructions:
        'Lakukan pembayaran sesuai nominal biaya kursus, lalu kirim nomor referensi pada halaman Data Pendaftar.',
      qrisImageUrl: '',
      isActive: true,
      isPrimary: false,
    });
    setFormOpen(true);
  };

  const openEditForm = (channel: PaymentChannel) => {
    setFormError(null);
    setForm({
      id: channel.id,
      category: channel.category,
      name: channel.name,
      provider: channel.provider,
      accountNumber: channel.accountNumber,
      accountHolder: channel.accountHolder,
      instructions: channel.instructions,
      qrisImageUrl: channel.qrisImageUrl || '',
      isActive: channel.isActive,
      isPrimary: Boolean(channel.isPrimary),
    });
    setFormOpen(true);
  };

  const handleQrisUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setFormError('Ukuran file gambar QRIS maksimal 500 KB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && isSafeLogoUrl(reader.result)) {
        setFormError(null);
        setForm((prev) => ({ ...prev, qrisImageUrl: reader.result as string }));
      } else {
        setFormError('Format file gambar QRIS tidak valid.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const name = form.name.trim();
    const provider = form.provider.trim();
    const accountNumber = form.accountNumber.trim();
    const accountHolder = form.accountHolder.trim();
    if (name.length < 2 || provider.length < 2 || accountNumber.length < 3) {
      setFormError('Nama metode, bank/penyedia, dan nomor tujuan wajib diisi.');
      return;
    }
    if (form.qrisImageUrl.trim() && !isSafeLogoUrl(form.qrisImageUrl.trim())) {
      setFormError('URL gambar QRIS harus diawali https:// atau http:// yang valid.');
      return;
    }

    const saved: PaymentChannel = {
      id: form.id || `pm-${Date.now()}`,
      category: form.category,
      name: name.slice(0, 80),
      provider: provider.slice(0, 80),
      accountNumber: accountNumber.slice(0, 60),
      accountHolder: accountHolder.slice(0, 120) || institutionName,
      instructions: form.instructions.trim().slice(0, 400),
      qrisImageUrl: form.qrisImageUrl.trim() || undefined,
      isActive: form.isActive,
      isPrimary: form.isPrimary,
    };

    const next = form.id
      ? channels.map((c) => (c.id === form.id ? saved : c))
      : [...channels, saved];

    onSaveChannels(next);
    setFormOpen(false);
  };

  const handleToggleActive = (id: string) => {
    onSaveChannels(
      channels.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
    );
  };

  const handleDelete = (channel: PaymentChannel) => {
    if (channel.isPrimary) return;
    if (!window.confirm(`Hapus metode pembayaran "${channel.name}"?`)) return;
    onSaveChannels(channels.filter((c) => c.id !== channel.id));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-medium text-blue-700">Sistem Pembayaran</p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight">
            Metode Pembayaran — {institutionName}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Kelola dan lihat saluran pembayaran resmi untuk biaya kursus melalui Transfer Bank, Virtual Account, dan QRIS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Tambah Metode
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Kembalikan daftar metode pembayaran ke bawaan awal?')) {
                    onResetChannels();
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onNavigate('registrations')}
            className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
          >
            Kirim Bukti Bayar
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">Saluran Aktif</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {counts.totalActive}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">Transfer Bank</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-blue-700">
            {counts.bank}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">Virtual Account</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-emerald-700">
            {counts.va}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="text-xs text-slate-500 mb-1">QRIS / E-Wallet</div>
          <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-amber-700">
            {counts.qris}
          </div>
        </div>
      </section>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar max-w-full w-fit">
        {(['all', ...PAYMENT_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              filter === cat
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat === 'all' ? 'Semua Metode' : cat}
          </button>
        ))}
      </div>

      {/* Cards */}
      {visibleChannels.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-1">
          <p className="text-sm font-medium text-slate-900">
            Belum ada metode pembayaran pada kategori ini
          </p>
          <p className="text-xs text-slate-500">
            {isSuperAdmin
              ? 'Klik "Tambah Metode" untuk menambahkan rekening, VA, atau QRIS baru.'
              : 'Pilih kategori lain untuk melihat saluran pembayaran yang tersedia.'}
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {visibleChannels.map((ch) => {
            const Icon = CATEGORY_ICONS[ch.category];
            const isCopied = copiedId === ch.id;
            return (
              <div
                key={ch.id}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                  ch.isActive ? 'border-slate-200' : 'border-slate-200/70 opacity-75'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-blue-700">
                          {ch.category}
                          {ch.isPrimary && ' · Utama'}
                        </div>
                        <h2 className="text-base font-semibold text-slate-900 truncate">
                          {ch.name}
                        </h2>
                        <p className="text-xs text-slate-500 truncate">{ch.provider}</p>
                      </div>
                    </div>
                    {!ch.isActive && (
                      <span className="text-[11px] font-medium text-rose-700 shrink-0">
                        Nonaktif
                      </span>
                    )}
                  </div>

                  {/* Account / VA / NMID Number with Copy */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500">
                          {ch.category === 'QRIS'
                            ? 'NMID / ID Merchant'
                            : ch.category === 'Virtual Account'
                              ? 'Nomor Virtual Account'
                              : 'Nomor Rekening'}
                        </div>
                        <div className="font-mono text-sm font-semibold text-slate-900 break-all mt-0.5 tabular-nums">
                          {ch.accountNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy(ch.id, ch.accountNumber)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Salin
                          </>
                        )}
                      </button>
                    </div>
                    <div className="text-xs text-slate-600 pt-1.5 border-t border-slate-200/70">
                      Atas Nama: <strong className="text-slate-900">{ch.accountHolder}</strong>
                    </div>
                  </div>

                  {ch.qrisImageUrl && (
                    <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-2.5">
                      <img
                        src={ch.qrisImageUrl}
                        alt={`QRIS ${ch.name}`}
                        className="w-16 h-16 object-contain rounded bg-white border border-slate-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium text-slate-900">
                          Kode QRIS Siap Scan
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewQris(ch)}
                          className="text-xs font-medium text-blue-700 hover:underline mt-0.5 cursor-pointer"
                        >
                          Perbesar Kode QR
                        </button>
                      </div>
                    </div>
                  )}

                  {ch.instructions && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {ch.instructions}
                    </p>
                  )}
                </div>

                {isSuperAdmin && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(ch.id)}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      {ch.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditForm(ch)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        Edit
                      </button>
                      {!ch.isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleDelete(ch)}
                          aria-label={`Hapus ${ch.name}`}
                          className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* Payment Flow Guide */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Alur Pembayaran &amp; Verifikasi
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <div className="font-mono font-semibold text-blue-700">01 · Pilih &amp; Transfer</div>
            <p className="text-slate-600 leading-relaxed">
              Pilih salah satu metode di atas (Transfer Bank, Virtual Account, atau QRIS) lalu bayar sesuai nominal biaya program.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-mono font-semibold text-blue-700">02 · Kirim Referensi</div>
            <p className="text-slate-600 leading-relaxed">
              Buka tab <strong>Pendaftaran Saya</strong>, pilih registrasi Anda, lalu kirim nomor referensi / nama pengirim.
            </p>
          </div>
          <div className="space-y-1">
            <div className="font-mono font-semibold text-blue-700">03 · Verifikasi Admin</div>
            <p className="text-slate-600 leading-relaxed">
              Operator atau Super Admin memverifikasi pembayaran dan mengubah status menjadi <strong>Lunas / Terverifikasi</strong>.
            </p>
          </div>
        </div>
      </section>

      {/* Add / Edit Payment Method Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto pb-safe">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {form.id ? 'Edit Metode Pembayaran' : 'Tambah Metode Pembayaran'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-5 space-y-4">
              {formError && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                  {formError}
                </div>
              )}

              {form.isPrimary && (
                <div className="text-xs text-blue-800 bg-blue-50 border border-blue-200 rounded-lg p-3">
                  Rekening utama ini disinkronkan dengan menu <strong>Pengaturan Lembaga</strong>. Untuk mengganti nama bank/rekening permanen di database, perbarui juga di sana.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={form.category}
                    disabled={form.isPrimary}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as PaymentCategory })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-100"
                  >
                    {PAYMENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Metode *
                  </label>
                  <input
                    required
                    maxLength={80}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Transfer BRI / QRIS Utama"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bank / Penyedia *
                  </label>
                  <input
                    required
                    maxLength={80}
                    value={form.provider}
                    onChange={(e) => setForm({ ...form, provider: e.target.value })}
                    placeholder="BRI / BCA / Semua E-Wallet"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {form.category === 'QRIS' ? 'NMID / ID Merchant *' : 'Nomor Rekening / VA *'}
                  </label>
                  <input
                    required
                    maxLength={60}
                    value={form.accountNumber}
                    onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                    placeholder="0123-01-000123-50-1"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Atas Nama Penerima *
                </label>
                <input
                  required
                  maxLength={120}
                  value={form.accountHolder}
                  onChange={(e) => setForm({ ...form, accountHolder: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Instruksi Pembayaran
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {form.category === 'QRIS' && (
                <div className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700">
                      Gambar Kode QRIS (Opsional)
                    </span>
                    <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Unggah
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={handleQrisUpload}
                      />
                    </label>
                  </div>
                  <input
                    type="url"
                    value={form.qrisImageUrl.startsWith('data:') ? '' : form.qrisImageUrl}
                    onChange={(e) => setForm({ ...form, qrisImageUrl: e.target.value })}
                    placeholder="Atau tempel URL gambar QRIS (https://...)"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  {form.qrisImageUrl && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={form.qrisImageUrl}
                        alt="Pratinjau QRIS"
                        className="w-16 h-16 object-contain rounded border border-slate-200 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, qrisImageUrl: '' })}
                        className="text-xs text-rose-700 hover:underline cursor-pointer"
                      >
                        Hapus Gambar
                      </button>
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                Aktifkan metode pembayaran ini untuk peserta
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Simpan Metode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QRIS Enlarged Preview Modal */}
      {previewQris && previewQris.qrisImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setPreviewQris(null)}
        >
          <div
            className="bg-white rounded-xl p-6 max-w-sm w-full space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <h3 className="text-sm font-semibold text-slate-900">{previewQris.name}</h3>
                <p className="text-xs text-slate-500">{previewQris.accountHolder}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQris(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewQris.qrisImageUrl}
              alt={`Kode QRIS ${previewQris.name}`}
              className="w-full max-w-[260px] mx-auto object-contain border border-slate-200 rounded-lg p-2 bg-white"
            />
            <div className="font-mono text-xs text-slate-600">{previewQris.accountNumber}</div>
          </div>
        </div>
      )}
    </div>
  );
}
