import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, Copy, LogIn, Printer } from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { PaymentReceiptModal, type PrintableReceiptData } from './PaymentReceiptModal';
import type { PaymentChannel } from '../lib/paymentMethods';
import {
  BLUEPRINT_LIMITS,
  EDUCATION_LEVELS,
  formatDateId,
  formatRupiah,
} from '../lib/validation';
import type {
  AppView,
  Cohort,
  Course,
  EducationLevel,
  RegistrationConfig,
} from '../types';
import type { RegistrationCreateInput } from '../services/firestoreService';

interface RegisterViewProps {
  courses: Course[];
  cohorts: Cohort[];
  config: RegistrationConfig | null;
  schoolLogo?: string;
  paymentChannels?: PaymentChannel[];
  preselectedCourseId: string;
  preselectedCohortId: string;
  isSignedIn: boolean;
  userDisplayName: string;
  userEmail: string;
  signingIn: boolean;
  onSignIn: () => Promise<void>;
  onSubmitRegistration: (
    input: RegistrationCreateInput
  ) => Promise<{ id: string; registrationCode: string }>;
  onNavigate: (view: AppView) => void;
}

export function RegisterView({
  courses,
  cohorts,
  config,
  schoolLogo,
  paymentChannels = [],
  preselectedCourseId,
  preselectedCohortId,
  isSignedIn,
  userDisplayName,
  userEmail,
  signingIn,
  onSignIn,
  onSubmitRegistration,
  onNavigate,
}: RegisterViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const activeCourses = useMemo(() => courses.filter((c) => c.isActive), [courses]);

  const [courseId, setCourseId] = useState<string>(preselectedCourseId);
  const [cohortId, setCohortId] = useState<string>(preselectedCohortId);
  const [fullName, setFullName] = useState<string>(userDisplayName || '');
  const [email, setEmail] = useState<string>(userEmail || '');
  const [phone, setPhone] = useState<string>('');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('SMA/SMK');
  const [occupation, setOccupation] = useState<string>('');
  const [city, setCity] = useState<string>('');
  const [motivation, setMotivation] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<PrintableReceiptData | null>(null);
  const [receiptPrintOpen, setReceiptPrintOpen] = useState(false);

  useEffect(() => {
    if (preselectedCourseId) setCourseId(preselectedCourseId);
    else if (!courseId && activeCourses.length > 0) setCourseId(activeCourses[0].id);
  }, [preselectedCourseId, activeCourses, courseId]);

  const matchingCohorts = useMemo(() => {
    return cohorts.filter(
      (c) => c.courseId === courseId && c.status === 'dibuka' && c.capacity > c.enrolledCount
    );
  }, [cohorts, courseId]);

  useEffect(() => {
    if (preselectedCohortId && matchingCohorts.some((c) => c.id === preselectedCohortId)) {
      setCohortId(preselectedCohortId);
    } else if (!matchingCohorts.some((c) => c.id === cohortId)) {
      setCohortId(matchingCohorts[0]?.id || '');
    }
  }, [preselectedCohortId, matchingCohorts, cohortId]);

  useEffect(() => {
    if (userDisplayName && !fullName) setFullName(userDisplayName);
    if (userEmail && !email) setEmail(userEmail);
  }, [userDisplayName, userEmail, fullName, email]);

  const selectedCourse = activeCourses.find((c) => c.id === courseId) || null;
  const selectedCohort = matchingCohorts.find((c) => c.id === cohortId) || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedCourse || !selectedCohort) {
      setError('Silakan pilih program kursus dan gelombang jadwal yang tersedia.');
      return;
    }
    if (fullName.trim().length < BLUEPRINT_LIMITS.fullNameMin) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!BLUEPRINT_LIMITS.emailPattern.test(email.trim())) {
      setError('Format email tidak valid.');
      return;
    }
    if (
      phone.trim().length < BLUEPRINT_LIMITS.phoneMin ||
      !BLUEPRINT_LIMITS.phonePattern.test(phone.trim())
    ) {
      setError('Nomor WhatsApp/Telepon minimal 8 digit angka.');
      return;
    }
    if (city.trim().length < BLUEPRINT_LIMITS.cityMin) {
      setError('Kota domisili wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmitRegistration({
        course: selectedCourse,
        cohort: selectedCohort,
        fullName,
        email,
        phone,
        educationLevel,
        occupation,
        city,
        motivation,
      });
      setReceipt({
        registrationCode: result.registrationCode,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        educationLevel,
        city: city.trim(),
        courseTitle: selectedCourse.title,
        cohortName: selectedCohort.batchName,
        feeIdr: selectedCourse.feeIdr,
        status: 'menunggu_pembayaran',
        paymentStatus: 'belum_bayar',
        createdAtText: formatDateId(new Date().toISOString()),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengirim pendaftaran.');
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="flex items-center gap-3.5 pb-5 border-b border-slate-100">
          <SchoolLogo
            src={schoolLogo}
            alt={`Logo ${config?.institutionName || 'LokaKomputer'}`}
            className="w-12 h-12"
          />
          <div>
            <div className="text-sm font-bold text-slate-900">
              {config?.institutionName || 'LokaKomputer'}
            </div>
            <div className="text-xs text-slate-500">
              Bukti Pendaftaran Online · {config?.academicYear || 'Periode 2027'}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-slate-900">
              Pendaftaran Berhasil Dikirim
            </h1>
            <p className="text-sm text-slate-600">
              Simpan kode registrasi di bawah ini dan lanjutkan dengan pembayaran sesuai nominal.
            </p>
          </div>
        </div>

        <div className="border-t border-b border-slate-100 py-5 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Kode Registrasi</span>
            <span className="font-mono font-semibold text-blue-700">
              {receipt.registrationCode}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Program Kursus</span>
            <span className="font-medium text-slate-900 text-right">{receipt.courseTitle}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Gelombang</span>
            <span className="text-slate-800">{receipt.cohortName}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Total Biaya</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatRupiah(receipt.feeIdr)}
            </span>
          </div>
        </div>

        {(() => {
          const activeChannels = paymentChannels.filter((c) => c.isActive);
          if (activeChannels.length > 0) {
            return (
              <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-3 text-xs text-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-slate-900">
                    Pilih Metode Pembayaran Resmi
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('payments')}
                    className="text-[11px] font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    Lihat Panduan &amp; QRIS
                  </button>
                </div>
                <div className="space-y-2">
                  {activeChannels.map((ch) => (
                    <div
                      key={ch.id}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">
                          {ch.name}{' '}
                          <span className="text-[11px] font-normal text-slate-500">
                            ({ch.category})
                          </span>
                        </div>
                        <div className="font-mono text-xs text-slate-700 break-all">
                          {ch.accountNumber} · a.n. {ch.accountHolder}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(ch.accountNumber);
                            setCopiedId(ch.id);
                            window.setTimeout(() => setCopiedId(null), 1800);
                          } catch {
                            // abaikan
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 border border-slate-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedId === ch.id ? (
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
                  ))}
                </div>
              </div>
            );
          }
          return config ? (
            <div className="bg-slate-50 rounded-lg p-4 space-y-1 text-xs text-slate-700">
              <div className="font-semibold text-slate-900">Tujuan Pembayaran Resmi</div>
              <div>
                {config.bankName} — <span className="font-mono font-medium">{config.bankAccountNumber}</span>
              </div>
              <div>Atas Nama: {config.bankAccountHolder}</div>
              <div className="text-slate-500 pt-1">
                Setelah transfer, kirimkan nomor referensi pada halaman Data Pendaftar.
              </div>
            </div>
          ) : null;
        })()}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setReceiptPrintOpen(false);
              setReceipt(null);
            }}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Daftar Program Lain
          </button>
          <button
            type="button"
            onClick={() => setReceiptPrintOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            Cetak Bukti
          </button>
          <button
            type="button"
            onClick={() => onNavigate('registrations')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Kirim Bukti Pembayaran
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <PaymentReceiptModal
          data={receiptPrintOpen ? receipt : null}
          config={config}
          schoolLogo={schoolLogo}
          onClose={() => setReceiptPrintOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Formulir Pendaftaran Peserta
        </h1>
        <p className="text-sm text-slate-600">
          Lengkapi pilihan program, gelombang jadwal, dan data diri peserta secara akurat.
        </p>
      </div>

      {config?.registrationOpen === false ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <h2 className="text-base font-semibold text-slate-900">
            Pendaftaran Sedang Ditutup Sementara
          </h2>
          <p className="text-sm text-slate-600">
            Silakan hubungi admin di {config.contactWhatsapp} atau {config.supportEmail} untuk jadwal pembukaan berikutnya.
          </p>
        </div>
      ) : !isSignedIn ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Masuk untuk Mengirim Pendaftaran
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Akun Google digunakan untuk mengamankan data pribadi peserta, menerbitkan kode registrasi unik, dan melacak status verifikasi pembayaran.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            disabled={signingIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Menghubungkan…' : 'Masuk dengan Google'}
          </button>
        </div>
      ) : activeCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <h2 className="text-base font-semibold text-slate-900">
            Belum Ada Program yang Dibuka
          </h2>
          <p className="text-sm text-slate-600">
            Admin perlu menambahkan program kursus dan gelombang jadwal terlebih dahulu pada menu Program & Jadwal.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Form Fields */}
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            {error && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                1. Pilih Program & Gelombang Kelas
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Program Kursus
                  </label>
                  <select
                    required
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {activeCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Gelombang Jadwal
                  </label>
                  <select
                    required
                    value={cohortId}
                    onChange={(e) => setCohortId(e.target.value)}
                    disabled={matchingCohorts.length === 0}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white disabled:bg-slate-50"
                  >
                    {matchingCohorts.length === 0 ? (
                      <option value="">Tidak ada gelombang tersedia</option>
                    ) : (
                      matchingCohorts.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.batchName} ({ch.mode} · sisa {ch.capacity - ch.enrolledCount})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2">
                2. Data Identitas Peserta
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap (Sesuai Sertifikat)
                  </label>
                  <input
                    required
                    maxLength={BLUEPRINT_LIMITS.fullNameMax}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Aktif
                  </label>
                  <input
                    required
                    type="email"
                    maxLength={BLUEPRINT_LIMITS.emailMax}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@domain.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor WhatsApp / Telepon
                  </label>
                  <input
                    required
                    maxLength={BLUEPRINT_LIMITS.phoneMax}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="081234567890"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kota Domisili
                  </label>
                  <input
                    required
                    maxLength={BLUEPRINT_LIMITS.cityMax}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Jakarta Selatan"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pendidikan Terakhir
                  </label>
                  <select
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {EDUCATION_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pekerjaan / Status (Opsional)
                  </label>
                  <input
                    maxLength={BLUEPRINT_LIMITS.occupationMax}
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder="Mahasiswa / Staf Admin"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tujuan Mengikuti Kursus (Opsional)
                </label>
                <textarea
                  rows={3}
                  maxLength={BLUEPRINT_LIMITS.motivationMax}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="Tuliskan kebutuhan belajar atau target karier singkat Anda..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Summary Column */}
          <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5 sticky top-6">
            <h2 className="text-sm font-semibold text-slate-900">Ringkasan Pendaftaran</h2>

            {selectedCourse ? (
              <div className="space-y-3 text-sm border-t border-b border-slate-100 py-4">
                <div>
                  <div className="text-xs text-slate-500 font-mono">{selectedCourse.code}</div>
                  <div className="font-medium text-slate-900 mt-0.5">{selectedCourse.title}</div>
                </div>
                <div className="text-xs text-slate-600">
                  {selectedCourse.level} · {selectedCourse.durationWeeks} minggu ·{' '}
                  {selectedCourse.sessionsCount} pertemuan
                </div>
                {selectedCohort && (
                  <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                    <div className="font-medium text-slate-800">{selectedCohort.batchName}</div>
                    <div>{selectedCohort.scheduleText}</div>
                    <div>
                      Mulai {formatDateId(selectedCohort.startDate)} · {selectedCohort.mode}
                    </div>
                    <div>Instruktur: {selectedCohort.instructorName}</div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Pilih program untuk melihat rincian biaya.</p>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Total Biaya Kursus</span>
              <span className="text-xl font-semibold font-mono tabular-nums text-slate-900">
                {selectedCourse ? formatRupiah(selectedCourse.feeIdr) : 'Rp 0'}
              </span>
            </div>

            {config && (
              <div className="text-xs text-slate-500 leading-relaxed">
                Pembayaran ditransfer ke {config.bankName} ({config.bankAccountNumber}) a.n.{' '}
                {config.bankAccountHolder} setelah kode registrasi terbit.
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedCourse || !selectedCohort}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {submitting ? 'Mengirim Pendaftaran…' : 'Kirim Pendaftaran'}
            </button>
          </aside>
        </form>
      )}
    </div>
  );
}
