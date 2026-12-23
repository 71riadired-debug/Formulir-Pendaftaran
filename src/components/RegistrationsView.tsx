import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, LogIn, Printer, RotateCcw, Search, Trash2, Upload, X } from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { PaymentStatusText, RegistrationStatusText } from './StatusBadge';
import { PaymentReceiptModal, type PrintableReceiptData } from './PaymentReceiptModal';
import { exportRegistrationsToExcel } from '../lib/excelTemplate';
import type { PaymentChannel } from '../lib/paymentMethods';
import {
  escapeCsvCell,
  formatDateId,
  formatRupiah,
  PAYMENT_METHODS,
} from '../lib/validation';
import type {
  AuditLog,
  Cohort,
  Course,
  PaymentMethod,
  PaymentStatus,
  Registration,
  RegistrationConfig,
  RegistrationStatus,
} from '../types';

interface RegistrationsViewProps {
  registrations: Registration[];
  courses: Course[];
  cohorts: Cohort[];
  auditLogs: AuditLog[];
  config: RegistrationConfig | null;
  schoolLogo?: string;
  paymentChannels?: PaymentChannel[];
  onUpdateSchoolLogo?: (dataUrl: string) => void;
  onResetSchoolLogo?: () => void;
  isAdmin: boolean;
  canVerify?: boolean;
  canManageSettings?: boolean;
  canViewAudit?: boolean;
  isInstructorView?: boolean;
  isSignedIn: boolean;
  loading: boolean;
  signingIn: boolean;
  onSignIn: () => Promise<void>;
  onSubmitPaymentProof: (
    registrationId: string,
    method: Exclude<PaymentMethod, ''>,
    ref: string,
    notes: string
  ) => Promise<void>;
  onCancelRegistration: (registrationId: string) => Promise<void>;
  onAdminUpdate: (
    reg: Registration,
    updates: {
      status: RegistrationStatus;
      paymentStatus: PaymentStatus;
      adminNotes: string;
      cohortId?: string;
      cohortName?: string;
    }
  ) => Promise<void>;
  onAdminDelete: (reg: Registration) => Promise<void>;
  onSaveConfig: (
    cfg: Omit<RegistrationConfig, 'updatedBy' | 'updatedAt'>
  ) => Promise<void>;
}

const STATUS_TABS: { key: string; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'menunggu_pembayaran', label: 'Belum Bayar' },
  { key: 'menunggu_verifikasi', label: 'Menunggu Cek' },
  { key: 'terverifikasi', label: 'Terverifikasi' },
  { key: 'daftar_tunggu', label: 'Daftar Tunggu' },
  { key: 'ditolak', label: 'Ditolak' },
  { key: 'dibatalkan', label: 'Dibatalkan' },
];

export function RegistrationsView({
  registrations,
  courses,
  cohorts,
  auditLogs,
  config,
  schoolLogo,
  paymentChannels = [],
  onUpdateSchoolLogo,
  onResetSchoolLogo,
  isAdmin,
  canVerify,
  canManageSettings,
  canViewAudit,
  isInstructorView,
  isSignedIn,
  loading,
  signingIn,
  onSignIn,
  onSubmitPaymentProof,
  onCancelRegistration,
  onAdminUpdate,
  onAdminDelete,
  onSaveConfig,
}: RegistrationsViewProps) {
  const [subTab, setSubTab] = useState<'list' | 'audit' | 'settings'>('list');
  const [copiedChannelId, setCopiedChannelId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedReg, setSelectedReg] = useState<Registration | null>(null);
  const [receiptData, setReceiptData] = useState<PrintableReceiptData | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Applicant payment modal state
  const [payMethod, setPayMethod] = useState<Exclude<PaymentMethod, ''>>('Transfer Bank');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  // Admin verification drawer state
  const [adminStatus, setAdminStatus] = useState<RegistrationStatus>('terverifikasi');
  const [adminPayStatus, setAdminPayStatus] = useState<PaymentStatus>('lunas');
  const [adminCohortId, setAdminCohortId] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  // Config form state
  const [cfgForm, setCfgForm] = useState<Omit<RegistrationConfig, 'updatedBy' | 'updatedAt'>>({
    institutionName: config?.institutionName || 'LokaKomputer',
    academicYear: config?.academicYear || '2027 · Periode Ganjil',
    bankName: config?.bankName || 'Bank Mandiri',
    bankAccountNumber: config?.bankAccountNumber || '124-00-0987654-3',
    bankAccountHolder: config?.bankAccountHolder || 'LKP LokaKomputer Nusantara',
    contactWhatsapp: config?.contactWhatsapp || '0812-3456-7890',
    supportEmail: config?.supportEmail || 'pendaftaran@lokakomputer.id',
    registrationOpen: config?.registrationOpen ?? true,
  });
  const [cfgSaved, setCfgSaved] = useState(false);

  const openDetail = (reg: Registration) => {
    setSelectedReg(reg);
    setActionError(null);
    setPayMethod(reg.paymentMethod ? reg.paymentMethod : 'Transfer Bank');
    setPayRef(reg.paymentRef || '');
    setPayNotes(reg.paymentNotes || '');
    setAdminStatus(reg.status);
    setAdminPayStatus(reg.paymentStatus);
    setAdminCohortId(reg.cohortId);
    setAdminNotes(reg.adminNotes || '');
  };

  const openReceipt = (reg: Registration) => {
    const rawCreatedAt = reg.createdAt as unknown;
    let createdAtText: string | undefined;
    if (rawCreatedAt && typeof (rawCreatedAt as { toDate?: () => Date }).toDate === 'function') {
      createdAtText = formatDateId(
        (rawCreatedAt as { toDate: () => Date }).toDate().toISOString()
      );
    } else if (typeof rawCreatedAt === 'string' && rawCreatedAt) {
      createdAtText = formatDateId(rawCreatedAt);
    }
    setReceiptData({
      registrationCode: reg.registrationCode,
      fullName: reg.fullName,
      email: reg.email,
      phone: reg.phone,
      educationLevel: reg.educationLevel,
      city: reg.city,
      courseTitle: reg.courseTitle,
      cohortName: reg.cohortName,
      feeIdr: reg.feeIdr,
      status: reg.status,
      paymentStatus: reg.paymentStatus,
      paymentMethod: reg.paymentMethod,
      paymentRef: reg.paymentRef,
      paymentNotes: reg.paymentNotes,
      adminNotes: reg.adminNotes,
      createdAtText,
    });
  };

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return registrations.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (courseFilter !== 'all' && r.courseId !== courseFilter) return false;
      if (!q) return true;
      return (
        r.registrationCode.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.courseTitle.toLowerCase().includes(q) ||
        (r.paymentRef || '').toLowerCase().includes(q)
      );
    });
  }, [registrations, statusFilter, courseFilter, searchTerm]);

  const handleExportCsv = () => {
    const headers = [
      'Kode Registrasi',
      'Nama Lengkap',
      'Email',
      'Telepon',
      'Pendidikan',
      'Kota',
      'Program Kursus',
      'Gelombang',
      'Biaya (IDR)',
      'Status Pendaftaran',
      'Status Pembayaran',
      'Metode Pembayaran',
      'Referensi Bayar',
      'Catatan Admin',
    ];
    const rows = filteredRows.map((r) => [
      r.registrationCode,
      r.fullName,
      r.email,
      r.phone,
      r.educationLevel,
      r.city,
      r.courseTitle,
      r.cohortName,
      r.feeIdr,
      r.status,
      r.paymentStatus,
      r.paymentMethod || '',
      r.paymentRef || '',
      r.adminNotes || '',
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'pendaftar-kursus-komputer.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleApplicantPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReg) return;
    setActionError(null);
    if (payRef.trim().length < 3) {
      setActionError('Nomor referensi pembayaran minimal 3 karakter.');
      return;
    }
    setSaving(true);
    try {
      await onSubmitPaymentProof(selectedReg.id, payMethod, payRef, payNotes);
      setSelectedReg(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal mengirim bukti pembayaran.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdminSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReg) return;
    setActionError(null);
    setSaving(true);
    try {
      const cohort = cohorts.find((c) => c.id === adminCohortId);
      await onAdminUpdate(selectedReg, {
        status: adminStatus,
        paymentStatus: adminPayStatus,
        adminNotes,
        cohortId: cohort?.id,
        cohortName: cohort?.batchName,
      });
      setSelectedReg(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal memperbarui verifikasi.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setCfgSaved(false);
    setActionError(null);
    try {
      await onSaveConfig(cfgForm);
      setCfgSaved(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto space-y-4">
        <h1 className="text-lg font-semibold text-slate-900">
          Masuk untuk Melihat Data Pendaftaran
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Data pendaftar dilindungi aturan privasi. Peserta hanya dapat mengakses pendaftaran miliknya sendiri, sedangkan admin mengelola seluruh transaksi.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          disabled={signingIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          {signingIn ? 'Menghubungkan…' : 'Masuk dengan Google'}
        </button>
      </div>
    );
  }

  const effectiveCanVerify = canVerify ?? isAdmin;
  const effectiveCanSettings = canManageSettings ?? isAdmin;
  const effectiveCanAudit = canViewAudit ?? isAdmin;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {isInstructorView
              ? 'Daftar Peserta Terverifikasi'
              : effectiveCanVerify
                ? 'Manajemen Data Pendaftar'
                : 'Pendaftaran Saya'}
          </h1>
          <p className="text-sm text-slate-600">
            {isInstructorView
              ? 'Daftar peserta yang telah lulus verifikasi pembayaran untuk absensi dan persiapan kelas.'
              : effectiveCanVerify
                ? 'Verifikasi pembayaran, kelola penempatan gelombang, ekspor laporan CSV/Excel, dan pantau jejak audit.'
                : 'Lacak status verifikasi, kirim referensi pembayaran, atau batalkan pendaftaran aktif.'}
          </p>
        </div>

        {(effectiveCanVerify || isInstructorView) && subTab === 'list' && filteredRows.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={() => exportRegistrationsToExcel(filteredRows)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor Excel (.xlsx)
            </button>
          </div>
        )}
      </div>

      {/* Admin / Operator Sub-Navigation */}
      {(effectiveCanAudit || effectiveCanSettings) && (
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => {
              setSubTab('list');
              setActionError(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              subTab === 'list'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Pendaftar
          </button>
          {effectiveCanAudit && (
            <button
              type="button"
              onClick={() => {
                setSubTab('audit');
                setActionError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                subTab === 'audit'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Log Aktivitas
            </button>
          )}
          {effectiveCanSettings && (
            <button
              type="button"
              onClick={() => {
                setSubTab('settings');
                setActionError(null);
                setCfgSaved(false);
                if (config) {
                  setCfgForm({
                    institutionName: config.institutionName,
                    academicYear: config.academicYear,
                    bankName: config.bankName,
                    bankAccountNumber: config.bankAccountNumber,
                    bankAccountHolder: config.bankAccountHolder,
                    contactWhatsapp: config.contactWhatsapp,
                    supportEmail: config.supportEmail,
                    registrationOpen: config.registrationOpen,
                  });
                }
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                subTab === 'settings'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pengaturan Pendaftaran
            </button>
          )}
        </div>
      )}

      {/* Registrations Table View */}
      {subTab === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar max-w-full">
              {STATUS_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setStatusFilter(t.key)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === t.key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari kode, nama, atau ref…"
                  className="pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg w-full sm:w-56"
                />
              </div>
              <select
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">Semua Program</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
                ))}
              </div>
            ) : filteredRows.length === 0 ? (
              <div className="p-12 text-center space-y-1">
                <p className="text-sm font-medium text-slate-900">
                  Tidak ada data pendaftaran ditemukan
                </p>
                <p className="text-xs text-slate-500">
                  Coba ubah filter status/pencarian atau buat pendaftaran baru.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile / Android Card List */}
                <div className="md:hidden divide-y divide-slate-100">
                  {filteredRows.map((reg) => (
                    <div key={reg.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-mono text-[11px] text-blue-700">
                            {reg.registrationCode}
                          </div>
                          <div className="font-semibold text-sm text-slate-900 truncate">
                            {reg.fullName}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {reg.courseTitle} · {reg.cohortName}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums text-xs font-semibold text-slate-900 shrink-0">
                          {formatRupiah(reg.feeIdr)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-slate-100">
                        <div className="flex items-center gap-3">
                          <RegistrationStatusText status={reg.status} />
                          <PaymentStatusText status={reg.paymentStatus} />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openReceipt(reg)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 bg-white active:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Cetak Bukti
                          </button>
                          <button
                            type="button"
                            onClick={() => openDetail(reg)}
                            className="px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 active:bg-blue-100 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {effectiveCanVerify
                              ? 'Verifikasi'
                              : isInstructorView
                                ? 'Rincian'
                                : reg.status === 'menunggu_pembayaran'
                                  ? 'Konfirmasi Bayar'
                                  : 'Rincian'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tablet / Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                        <th className="py-3 px-6">Kode</th>
                        <th className="py-3 px-4">Peserta</th>
                        <th className="py-3 px-4">Program & Gelombang</th>
                        <th className="py-3 px-4 text-right">Biaya</th>
                        <th className="py-3 px-4">Pembayaran</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-6 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRows.map((reg) => (
                        <tr key={reg.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-6 font-mono text-xs text-slate-800 whitespace-nowrap">
                            {reg.registrationCode}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-900">{reg.fullName}</div>
                            <div className="text-xs text-slate-500">
                              {reg.email} · {reg.phone}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-slate-800 truncate max-w-[230px]">
                              {reg.courseTitle}
                            </div>
                            <div className="text-xs text-slate-500">{reg.cohortName}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                            {formatRupiah(reg.feeIdr)}
                          </td>
                          <td className="py-3.5 px-4">
                            <PaymentStatusText status={reg.paymentStatus} />
                            {reg.paymentRef && (
                              <div className="font-mono text-[11px] text-slate-400 truncate max-w-[120px]">
                                {reg.paymentRef}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <RegistrationStatusText status={reg.status} />
                          </td>
                          <td className="py-3.5 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openReceipt(reg)}
                                title="Cetak Bukti Pembayaran"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Cetak Bukti
                              </button>
                              <button
                                type="button"
                                onClick={() => openDetail(reg)}
                                className="px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                              >
                                {effectiveCanVerify
                                  ? 'Verifikasi'
                                  : isInstructorView
                                    ? 'Rincian'
                                    : reg.status === 'menunggu_pembayaran'
                                      ? 'Konfirmasi Bayar'
                                      : 'Rincian'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Admin Audit Log View */}
      {effectiveCanAudit && subTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Belum ada aktivitas admin yang tercatat.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Aksi</th>
                    <th className="py-3 px-4">Admin</th>
                    <th className="py-3 px-4">Objek</th>
                    <th className="py-3 px-6">Ringkasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-3 px-6 font-mono text-xs text-slate-800 whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {log.actorEmail}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                        {log.targetType}
                      </td>
                      <td className="py-3 px-6 text-xs text-slate-700">{log.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Admin Settings View */}
      {effectiveCanSettings && subTab === 'settings' && (
        <form
          onSubmit={handleSaveConfigSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 max-w-2xl space-y-5"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Pengaturan Periode & Rekening Pembayaran
          </h2>

          {/* School Logo Upload */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
            <SchoolLogo
              src={schoolLogo}
              alt="Logo Sekolah Saat Ini"
              className="w-16 h-16 border border-slate-200 p-1 rounded-lg"
            />
            <div className="space-y-2 flex-1">
              <div>
                <div className="text-xs font-semibold text-slate-900">Logo Sekolah / Lembaga</div>
                <p className="text-xs text-slate-500">
                  Ditampilkan di navigasi, halaman utama, dan bukti pendaftaran peserta (PNG, JPG, WebP, atau SVG maks. 500 KB).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Ganti Logo
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 512 * 1024) {
                        setActionError('Ukuran file logo maksimal 500 KB.');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string' && onUpdateSchoolLogo) {
                          setActionError(null);
                          onUpdateSchoolLogo(reader.result);
                        }
                      };
                      reader.readAsDataURL(file);
                      e.target.value = '';
                    }}
                  />
                </label>
                {onResetSchoolLogo && (
                  <button
                    type="button"
                    onClick={onResetSchoolLogo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 rounded-md cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Default
                  </button>
                )}
              </div>
            </div>
          </div>

          {actionError && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
              {actionError}
            </div>
          )}
          {cfgSaved && (
            <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
              Pengaturan berhasil disimpan.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lembaga
              </label>
              <input
                required
                value={cfgForm.institutionName}
                onChange={(e) => setCfgForm({ ...cfgForm, institutionName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Periode Akademik
              </label>
              <input
                required
                value={cfgForm.academicYear}
                onChange={(e) => setCfgForm({ ...cfgForm, academicYear: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama Bank</label>
              <input
                required
                value={cfgForm.bankName}
                onChange={(e) => setCfgForm({ ...cfgForm, bankName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Rekening
              </label>
              <input
                required
                value={cfgForm.bankAccountNumber}
                onChange={(e) => setCfgForm({ ...cfgForm, bankAccountNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Atas Nama</label>
              <input
                required
                value={cfgForm.bankAccountHolder}
                onChange={(e) => setCfgForm({ ...cfgForm, bankAccountHolder: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                WhatsApp Layanan
              </label>
              <input
                required
                value={cfgForm.contactWhatsapp}
                onChange={(e) => setCfgForm({ ...cfgForm, contactWhatsapp: e.target.value })}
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
                value={cfgForm.supportEmail}
                onChange={(e) => setCfgForm({ ...cfgForm, supportEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={cfgForm.registrationOpen}
              onChange={(e) => setCfgForm({ ...cfgForm, registrationOpen: e.target.checked })}
              className="rounded border-slate-300 text-blue-700"
            />
            Buka penerimaan pendaftaran online
          </label>

          <div className="pt-3 border-t border-slate-100">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Menyimpan…' : 'Simpan Pengaturan'}
            </button>
          </div>
        </form>
      )}

      {/* Detail / Verification Drawer */}
      {selectedReg && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-4 sm:p-6 pb-20 sm:pb-6 space-y-6 border-l border-slate-200 pb-safe">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="font-mono text-xs text-blue-700">
                  {selectedReg.registrationCode}
                </div>
                <h2 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {selectedReg.fullName}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                  <RegistrationStatusText status={selectedReg.status} />
                  <button
                    type="button"
                    onClick={() => openReceipt(selectedReg)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Cetak Bukti Pembayaran
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReg(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {actionError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {actionError}
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-xs border-b border-slate-100 pb-5">
              <div>
                <dt className="text-slate-500">Program</dt>
                <dd className="text-slate-900 font-medium mt-0.5">{selectedReg.courseTitle}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Gelombang</dt>
                <dd className="text-slate-900 font-medium mt-0.5">{selectedReg.cohortName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Email</dt>
                <dd className="text-slate-800 mt-0.5 break-all">{selectedReg.email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Telepon</dt>
                <dd className="text-slate-800 font-mono mt-0.5">{selectedReg.phone}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Pendidikan</dt>
                <dd className="text-slate-800 mt-0.5">{selectedReg.educationLevel}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Domisili</dt>
                <dd className="text-slate-800 mt-0.5">{selectedReg.city}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Biaya Kursus</dt>
                <dd className="text-slate-900 font-mono font-semibold mt-0.5">
                  {formatRupiah(selectedReg.feeIdr)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Referensi Bayar</dt>
                <dd className="text-slate-800 font-mono mt-0.5">
                  {selectedReg.paymentRef || '—'}
                </dd>
              </div>
              {selectedReg.paymentNotes && (
                <div className="col-span-2">
                  <dt className="text-slate-500">Catatan Pembayaran Peserta</dt>
                  <dd className="text-slate-800 mt-0.5">{selectedReg.paymentNotes}</dd>
                </div>
              )}
              {selectedReg.adminNotes && (
                <div className="col-span-2">
                  <dt className="text-slate-500">Catatan Admin</dt>
                  <dd className="text-slate-800 mt-0.5">{selectedReg.adminNotes}</dd>
                </div>
              )}
            </dl>

            {/* Admin / Operator Actions */}
            {effectiveCanVerify ? (
              <form onSubmit={handleAdminSave} className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">Panel Verifikasi</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Status Pendaftaran
                    </label>
                    <select
                      value={adminStatus}
                      onChange={(e) => setAdminStatus(e.target.value as RegistrationStatus)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
                      <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
                      <option value="terverifikasi">Terverifikasi</option>
                      <option value="daftar_tunggu">Daftar Tunggu</option>
                      <option value="ditolak">Ditolak</option>
                      <option value="dibatalkan">Dibatalkan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Status Pembayaran
                    </label>
                    <select
                      value={adminPayStatus}
                      onChange={(e) => setAdminPayStatus(e.target.value as PaymentStatus)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="belum_bayar">Belum Bayar</option>
                      <option value="menunggu_verifikasi">Menunggu Cek</option>
                      <option value="lunas">Lunas</option>
                      <option value="ditolak">Ditolak</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Penempatan Gelombang
                  </label>
                  <select
                    value={adminCohortId}
                    onChange={(e) => setAdminCohortId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    {cohorts
                      .filter((c) => c.courseId === selectedReg.courseId)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.batchName} ({c.enrolledCount}/{c.capacity})
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Catatan Verifikasi / Tindak Lanjut
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Contoh: Pembayaran telah diterima, tautan grup kelas dikirim ke WhatsApp."
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={async () => {
                        if (window.confirm(`Hapus permanen data ${selectedReg.registrationCode}?`)) {
                          await onAdminDelete(selectedReg);
                          setSelectedReg(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    {saving ? 'Menyimpan…' : 'Simpan Verifikasi'}
                  </button>
                </div>
              </form>
            ) : isInstructorView ? (
              <p className="text-xs text-slate-500 border-t border-slate-100 pt-4">
                Anda masuk sebagai Instruktur (akses lihat saja untuk peserta terverifikasi).
              </p>
            ) : (
              <>
                {selectedReg.status === 'menunggu_pembayaran' && (
                  <form onSubmit={handleApplicantPayment} className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Kirim Konfirmasi Pembayaran
                    </h3>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Metode Pembayaran
                      </label>
                      <select
                        value={payMethod}
                        onChange={(e) =>
                          setPayMethod(e.target.value as Exclude<PaymentMethod, ''>)
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    {(() => {
                      const matching = paymentChannels.filter(
                        (c) => c.isActive && c.category === payMethod
                      );
                      if (matching.length > 0) {
                        return (
                          <div className="space-y-2">
                            {matching.map((ch) => (
                              <div
                                key={ch.id}
                                className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-lg p-3 space-y-2"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900">{ch.name}</div>
                                    <div className="font-mono text-xs text-slate-800 break-all mt-0.5">
                                      {ch.accountNumber}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      a.n. {ch.accountHolder}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(ch.accountNumber);
                                        setCopiedChannelId(ch.id);
                                        window.setTimeout(() => setCopiedChannelId(null), 1800);
                                      } catch {
                                        // abaikan
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    {copiedChannelId === ch.id ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-600" />
                                        Tersalin
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        Salin
                                      </>
                                    )}
                                  </button>
                                </div>
                                {ch.qrisImageUrl && (
                                  <img
                                    src={ch.qrisImageUrl}
                                    alt={`QRIS ${ch.name}`}
                                    className="w-36 h-36 object-contain border border-slate-200 rounded-lg p-1.5 bg-white"
                                  />
                                )}
                                {ch.instructions && (
                                  <p className="text-[11px] text-slate-500 leading-relaxed">
                                    {ch.instructions}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return config ? (
                        <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3">
                          Transfer ke <span className="font-semibold">{config.bankName}</span>{' '}
                          <span className="font-mono">{config.bankAccountNumber}</span> a.n.{' '}
                          {config.bankAccountHolder}.
                        </div>
                      ) : null;
                    })()}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor Referensi / Nama Pengirim
                      </label>
                      <input
                        required
                        maxLength={80}
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        placeholder="TRF-20270112-8891"
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Catatan Tambahan (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={payNotes}
                        onChange={(e) => setPayNotes(e.target.value)}
                        placeholder="Transfer pukul 10.15 WIB dari rekening BCA."
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      {saving ? 'Mengirim…' : 'Kirim Konfirmasi Pembayaran'}
                    </button>
                  </form>
                )}

                {['menunggu_pembayaran', 'menunggu_verifikasi'].includes(selectedReg.status) && (
                  <div className="pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={async () => {
                        if (window.confirm('Batalkan pendaftaran ini?')) {
                          await onCancelRegistration(selectedReg.id);
                          setSelectedReg(null);
                        }
                      }}
                      className="text-xs font-medium text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-lg cursor-pointer"
                    >
                      Batalkan Pendaftaran
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <PaymentReceiptModal
        data={receiptData}
        config={config}
        schoolLogo={schoolLogo}
        onClose={() => setReceiptData(null)}
      />
    </div>
  );
}
