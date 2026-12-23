import React, { useEffect, useState } from 'react';
import { Check, Link2, RotateCcw, Save, Upload } from 'lucide-react';
import {
  DEFAULT_INSTITUTION_NAME,
  DEFAULT_SCHOOL_LOGO,
  isSafeLogoUrl,
  SchoolLogo,
} from './SchoolLogo';
import type { RegistrationConfig } from '../types';

interface SettingsViewProps {
  config: RegistrationConfig | null;
  schoolLogo: string;
  institutionNameFallback: string;
  onUpdateSchoolLogo: (dataUrl: string) => void;
  onResetSchoolLogo: () => void;
  onSaveConfig: (
    cfg: Omit<RegistrationConfig, 'updatedBy' | 'updatedAt'>
  ) => Promise<void>;
}

export function SettingsView({
  config,
  schoolLogo,
  institutionNameFallback,
  onUpdateSchoolLogo,
  onResetSchoolLogo,
  onSaveConfig,
}: SettingsViewProps) {
  const [form, setForm] = useState({
    institutionName: config?.institutionName || institutionNameFallback || DEFAULT_INSTITUTION_NAME,
    academicYear: config?.academicYear || '2027 · Periode Ganjil',
    bankName: config?.bankName || 'Bank Mandiri',
    bankAccountNumber: config?.bankAccountNumber || '',
    bankAccountHolder: config?.bankAccountHolder || '',
    contactWhatsapp: config?.contactWhatsapp || '',
    supportEmail: config?.supportEmail || '',
    registrationOpen: config?.registrationOpen ?? true,
  });

  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [logoError, setLogoError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setForm({
      institutionName:
        config?.institutionName || institutionNameFallback || DEFAULT_INSTITUTION_NAME,
      academicYear: config?.academicYear || '2027 · Periode Ganjil',
      bankName: config?.bankName || 'Bank Mandiri',
      bankAccountNumber: config?.bankAccountNumber || '',
      bankAccountHolder: config?.bankAccountHolder || '',
      contactWhatsapp: config?.contactWhatsapp || '',
      supportEmail: config?.supportEmail || '',
      registrationOpen: config?.registrationOpen ?? true,
    });
  }, [config, institutionNameFallback]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      setLogoError('Ukuran file logo maksimal 500 KB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && isSafeLogoUrl(reader.result)) {
        setLogoError(null);
        onUpdateSchoolLogo(reader.result);
      } else {
        setLogoError('Format file gambar tidak valid.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleApplyLogoUrl = () => {
    const trimmed = logoUrlInput.trim();
    if (!trimmed) {
      setLogoError('Masukkan URL gambar logo terlebih dahulu.');
      return;
    }
    if (!isSafeLogoUrl(trimmed)) {
      setLogoError('URL logo harus diawali https:// atau http:// yang valid.');
      return;
    }
    setLogoError(null);
    onUpdateSchoolLogo(trimmed);
    setLogoUrlInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSavedNotice(false);
    const cleanName = form.institutionName.trim();
    if (cleanName.length < 2) {
      setSaveError('Nama lembaga kursus minimal 2 karakter.');
      return;
    }
    setSaving(true);
    try {
      await onSaveConfig({
        ...form,
        institutionName: cleanName,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 4000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const previewName = form.institutionName.trim() || DEFAULT_INSTITUTION_NAME;

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-1 max-w-3xl">
        <p className="text-xs font-medium text-blue-700">Identitas &amp; Konfigurasi</p>
        <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight">
          Pengaturan Logo &amp; Nama Lembaga Kursus
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Ubah logo, nama lembaga kursus, periode pendaftaran, dan rekening pembayaran resmi. Perubahan nama dan logo otomatis tampil di sidebar, header seluler, judul browser, dan bukti pendaftaran.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Branding Preview */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="text-xs font-semibold text-slate-500">
              Pratinjau Langsung
            </div>

            {/* Sidebar / Header preview */}
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                Sidebar &amp; Header Aplikasi
              </div>
              <div className="px-4 py-3 bg-white flex items-center gap-2.5">
                <SchoolLogo
                  src={schoolLogo}
                  alt={`Logo ${previewName}`}
                  className="w-8 h-8"
                />
                <span className="text-base font-bold tracking-tight text-slate-900 truncate">
                  {previewName}
                </span>
              </div>
            </div>

            {/* Receipt / Hero preview */}
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-500">
                Header Bukti Pendaftaran
              </div>
              <div className="p-4 bg-white flex items-center gap-3">
                <SchoolLogo
                  src={schoolLogo}
                  alt={`Logo ${previewName}`}
                  className="w-12 h-12 border border-slate-100 p-1 rounded-lg"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {previewName}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {form.academicYear || '2027 · Periode Ganjil'}
                  </div>
                  <div className="text-[11px] text-blue-700 font-medium mt-0.5">
                    {form.registrationOpen ? 'Pendaftaran Dibuka' : 'Pendaftaran Ditutup'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right: Logo Upload + Institution Form */}
        <div className="lg:col-span-8 space-y-6">
          {/* Logo Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Logo Lembaga Kursus
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Unggah file PNG, JPG, WebP, atau SVG (maks. 500 KB) atau tempel tautan URL gambar.
              </p>
            </div>

            {logoError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {logoError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
              <SchoolLogo
                src={schoolLogo}
                alt={`Logo ${previewName}`}
                className="w-20 h-20 border border-slate-200 p-1.5 rounded-xl bg-white"
              />
              <div className="space-y-3 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Unggah Logo Baru
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setLogoError(null);
                      onResetSchoolLogo();
                    }}
                    disabled={schoolLogo === DEFAULT_SCHOOL_LOGO}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reset Default
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Perubahan logo langsung diterapkan dan tersimpan otomatis di perangkat ini.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="logo-url-input"
                className="block text-xs font-medium text-slate-700"
              >
                Atau Gunakan URL Gambar Logo (Opsional)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="logo-url-input"
                    type="url"
                    value={logoUrlInput}
                    onChange={(e) => setLogoUrlInput(e.target.value)}
                    placeholder="https://contoh.id/logo-lembaga.png"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyLogoUrl}
                  className="px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Terapkan URL
                </button>
              </div>
            </div>
          </section>

          {/* Institution Name & Config Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Nama Lembaga &amp; Informasi Pendaftaran
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Disimpan ke database utama agar tampil sama bagi seluruh admin, instruktur, dan peserta.
              </p>
            </div>

            {saveError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {saveError}
              </div>
            )}

            {savedNotice && (
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                Nama lembaga dan pengaturan berhasil disimpan.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lembaga Kursus *
                </label>
                <input
                  required
                  maxLength={120}
                  value={form.institutionName}
                  onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
                  placeholder="Contoh: LKP Bintang Komputer"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Periode / Tahun Akademik *
                </label>
                <input
                  required
                  maxLength={40}
                  value={form.academicYear}
                  onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                  placeholder="2027 · Periode Ganjil"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Bank
                </label>
                <input
                  required
                  maxLength={60}
                  value={form.bankName}
                  onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Rekening
                </label>
                <input
                  required
                  maxLength={40}
                  value={form.bankAccountNumber}
                  onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Atas Nama Rekening
                </label>
                <input
                  required
                  maxLength={120}
                  value={form.bankAccountHolder}
                  onChange={(e) => setForm({ ...form, bankAccountHolder: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor WhatsApp Layanan
                </label>
                <input
                  required
                  maxLength={24}
                  value={form.contactWhatsapp}
                  onChange={(e) => setForm({ ...form, contactWhatsapp: e.target.value })}
                  placeholder="0812-3456-7890"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Layanan
                </label>
                <input
                  required
                  type="email"
                  maxLength={160}
                  value={form.supportEmail}
                  onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                  placeholder="admin@lembaga.id"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={form.registrationOpen}
                onChange={(e) => setForm({ ...form, registrationOpen: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              Buka penerimaan pendaftaran online
            </label>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                Nama lembaga langsung diperbarui di seluruh tab &amp; halaman setelah disimpan.
              </span>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                {saving ? 'Menyimpan…' : 'Simpan Pengaturan Lembaga'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
