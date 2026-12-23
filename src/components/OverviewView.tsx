import { ArrowRight, BookOpen, Calendar, CheckSquare, Users } from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { CohortStatusText, RegistrationStatusText } from './StatusBadge';
import { formatDateId, formatRupiah } from '../lib/validation';
import type {
  AppView,
  Cohort,
  Course,
  Registration,
  RegistrationConfig,
  RegistrationStatus,
} from '../types';

interface OverviewViewProps {
  courses: Course[];
  cohorts: Cohort[];
  registrations: Registration[];
  config: RegistrationConfig | null;
  schoolLogo?: string;
  isAdmin: boolean;
  isSignedIn: boolean;
  loading: boolean;
  onNavigate: (view: AppView) => void;
  onSelectRegisterCohort: (courseId: string, cohortId: string) => void;
  onSeedCatalog: () => Promise<void>;
  seeding: boolean;
}

const FUNNEL_STAGES: { key: RegistrationStatus; label: string; barClass: string }[] = [
  { key: 'menunggu_pembayaran', label: 'Menunggu Pembayaran', barClass: 'bg-amber-500' },
  { key: 'menunggu_verifikasi', label: 'Menunggu Verifikasi', barClass: 'bg-sky-600' },
  { key: 'terverifikasi', label: 'Terverifikasi (Lunas)', barClass: 'bg-emerald-600' },
  { key: 'daftar_tunggu', label: 'Daftar Tunggu', barClass: 'bg-slate-400' },
];

export function OverviewView({
  courses,
  cohorts,
  registrations,
  config,
  schoolLogo,
  isAdmin,
  isSignedIn,
  loading,
  onNavigate,
  onSelectRegisterCohort,
  onSeedCatalog,
  seeding,
}: OverviewViewProps) {
  const activeCourses = courses.filter((c) => c.isActive);
  const openCohorts = cohorts.filter((c) => c.status === 'dibuka');
  const totalSeatsLeft = openCohorts.reduce(
    (sum, c) => sum + Math.max(0, c.capacity - c.enrolledCount),
    0
  );
  const totalRegs = registrations.length;
  const verifiedRegs = registrations.filter((r) => r.status === 'terverifikasi').length;

  return (
    <div className="space-y-8">
      {/* Intro Hero Block */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 max-w-2xl">
          <SchoolLogo
            src={schoolLogo}
            alt={`Logo ${config?.institutionName || 'LokaKomputer'}`}
            className="w-16 h-16 lg:w-20 lg:h-20 border border-slate-100 p-1 rounded-xl"
          />
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-blue-700">
              {config?.institutionName || 'LokaKomputer'}
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              {config?.academicYear || 'Periode Pendaftaran 2027'}
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              {config?.registrationOpen === false ? 'Pendaftaran Ditutup Sementara' : 'Pendaftaran Online Dibuka'}
            </p>
            <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight text-balance">
              Manajemen Pendaftaran Online Kursus Komputer
            </h1>
            <p className="text-sm lg:text-[15px] text-slate-600 leading-relaxed">
              Satu pusat kendali untuk mengelola katalog program kursus, gelombang jadwal, formulir registrasi peserta, verifikasi pembayaran, hingga audit operasional.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('structure')}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lihat Struktur Sistem
          </button>
          <button
            type="button"
            onClick={() => onNavigate('register')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pendaftaran Baru
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Admin Empty Database Notice */}
      {!loading && isAdmin && courses.length === 0 && (
        <section className="bg-slate-900 text-white rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Database Katalog Masih Kosong</h2>
            <p className="text-sm text-slate-300">
              Inisialisasi 4 program kursus unggulan, 4 gelombang jadwal, dan konfigurasi rekening pembayaran resmi dalam satu klik.
            </p>
          </div>
          <button
            type="button"
            onClick={onSeedCatalog}
            disabled={seeding}
            className="px-4 py-2 text-sm font-medium bg-white text-slate-900 hover:bg-slate-100 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding ? 'Menginisialisasi…' : 'Muat Data Awal'}
          </button>
        </section>
      )}

      {/* 4-Metric KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Program Aktif</span>
            <BookOpen className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {loading ? '—' : activeCourses.length}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {courses.length} total program di katalog
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Gelombang Dibuka</span>
            <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {loading ? '—' : openCohorts.length}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Dari {cohorts.length} jadwal kelas terjadwal
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">Sisa Kuota Kursi</span>
            <Users className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {loading ? '—' : totalSeatsLeft}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pada gelombang berstatus dibuka
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-medium">
              {isAdmin ? 'Total Pendaftar' : 'Pendaftaran Saya'}
            </span>
            <CheckSquare className="w-4 h-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 tabular-nums font-mono">
            {!isSignedIn ? '0' : loading ? '—' : totalRegs}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isSignedIn
              ? `${verifiedRegs} status terverifikasi lunas`
              : 'Masuk untuk melacak status'}
          </p>
        </div>
      </section>

      {/* Main Split: Funnel + Upcoming Cohorts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Registration Funnel / Workflow Summary */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {isAdmin ? 'Distribusi Status Pendaftaran' : 'Ringkasan Alur Status'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSignedIn
                  ? 'Proporsi berdasarkan data pendaftaran aktif saat ini.'
                  : 'Masuk dengan akun Google untuk melihat progres pendaftaran Anda.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('registrations')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Rincian
            </button>
          </div>

          <div className="space-y-4">
            {FUNNEL_STAGES.map((stage) => {
              const count = registrations.filter((r) => r.status === stage.key).length;
              const pct = totalRegs > 0 ? Math.round((count / totalRegs) * 100) : 0;
              return (
                <div key={stage.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{stage.label}</span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${stage.barClass}`}
                      style={{ width: `${Math.max(count > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Rekening Resmi Pembayaran</span>
            <span className="font-mono font-medium text-slate-900">
              {config ? `${config.bankName} · ${config.bankAccountNumber}` : 'Belum dikonfigurasi'}
            </span>
          </div>
        </section>

        {/* Upcoming Cohorts Table */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 pb-4 flex items-center justify-between border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Jadwal Gelombang Terdekat
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pantau ketersediaan kursi dan langsung menuju formulir registrasi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Semua Jadwal
            </button>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-slate-100 rounded-md animate-pulse" />
              ))}
            </div>
          ) : cohorts.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900 mb-1">
                Belum ada gelombang kelas tersedia
              </p>
              <p className="text-xs text-slate-500 mb-4">
                {isAdmin
                  ? 'Tambahkan program kursus dan gelombang jadwal pada menu Program & Jadwal.'
                  : 'Admin belum membuka gelombang pendaftaran baru untuk periode ini.'}
              </p>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('programs')}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Kelola Program & Jadwal
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                    <th className="py-3 px-6">Program & Gelombang</th>
                    <th className="py-3 px-4">Mulai</th>
                    <th className="py-3 px-4 text-right">Kuota</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {cohorts.slice(0, 5).map((cohort) => {
                    const remaining = Math.max(0, cohort.capacity - cohort.enrolledCount);
                    const courseFee = courses.find((c) => c.id === cohort.courseId)?.feeIdr;
                    return (
                      <tr key={cohort.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="font-medium text-slate-900 truncate max-w-[260px]">
                            {cohort.courseTitle}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {cohort.batchName} · {cohort.mode}
                            {typeof courseFee === 'number' && ` · ${formatRupiah(courseFee)}`}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
                          {formatDateId(cohort.startDate)}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {cohort.enrolledCount}/{cohort.capacity}
                          <span className="block text-[11px] text-slate-400">
                            Sisa {remaining}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <CohortStatusText status={cohort.status} />
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            disabled={cohort.status !== 'dibuka' || remaining === 0}
                            onClick={() => onSelectRegisterCohort(cohort.courseId, cohort.id)}
                            className="px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 disabled:text-slate-400 disabled:hover:bg-transparent rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                          >
                            Daftar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Recent Registrations */}
      {isSignedIn && registrations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-6 pb-4 flex items-center justify-between border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {isAdmin ? 'Pendaftaran Masuk Terbaru' : 'Riwayat Pendaftaran Terbaru'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Menampilkan maksimal 5 transaksi terakhir.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('registrations')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Buka Semua
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Kode</th>
                  <th className="py-3 px-4">Peserta</th>
                  <th className="py-3 px-4">Program</th>
                  <th className="py-3 px-4 text-right">Biaya</th>
                  <th className="py-3 px-6">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {registrations.slice(0, 5).map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-6 font-mono text-xs text-slate-700 whitespace-nowrap">
                      {reg.registrationCode}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{reg.fullName}</div>
                      <div className="text-xs text-slate-500">{reg.city}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 truncate max-w-[240px]">{reg.courseTitle}</div>
                      <div className="text-xs text-slate-500">{reg.cohortName}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {formatRupiah(reg.feeIdr)}
                    </td>
                    <td className="py-3 px-6">
                      <RegistrationStatusText status={reg.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
