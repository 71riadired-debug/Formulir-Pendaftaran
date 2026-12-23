import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  LogOut,
  Minus,
  RefreshCw,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import {
  USER_ROLE_LABELS,
  type AppView,
  type StaffInvite,
  type UserRole,
} from '../types';

interface LoginViewProps {
  institutionName: string;
  schoolLogo?: string;
  isSignedIn: boolean;
  userDisplayName: string;
  userEmail: string;
  role: UserRole;
  isSuperAdmin: boolean;
  isOperatorOrAbove: boolean;
  isInstructorOrAbove: boolean;
  pendingInvite: StaffInvite | null;
  accountInactive: boolean;
  signingIn: boolean;
  error?: string | null;
  errorCode?: string | null;
  onSignIn: () => Promise<void>;
  onLogOut: () => Promise<void>;
  onNavigate: (view: AppView) => void;
}

const ROLE_ORDER: UserRole[] = ['super_admin', 'operator', 'instruktur', 'peserta'];

const ROLE_MENUS: Record<UserRole, string[]> = {
  super_admin: [
    'Ringkasan & Statistik Lengkap',
    'Program & Jadwal (Tambah / Ubah / Hapus)',
    'Data Pendaftar (Verifikasi & Hapus)',
    'Kelola Pengguna & Peran RBAC',
    'Pengaturan Rekening, Logo & Sheet',
  ],
  operator: [
    'Ringkasan & Statistik Pendaftaran',
    'Verifikasi Pembayaran & Status Pendaftar',
    'Riwayat Aktivitas (Audit Log)',
    'Ekspor Laporan CSV / Excel',
    'Sheet & Apps Script',
  ],
  instruktur: [
    'Program & Jadwal Kelas',
    'Daftar Peserta Terverifikasi (Lunas)',
    'Ekspor Daftar Hadir / CSV & Excel',
  ],
  peserta: [
    'Katalog Program & Jadwal',
    'Formulir Pendaftaran Baru',
    'Kirim Referensi Pembayaran',
    'Pantau Status Pendaftaran Sendiri',
  ],
};

const PERMISSION_MATRIX: {
  feature: string;
  super_admin: boolean;
  operator: boolean;
  instruktur: boolean;
  peserta: boolean;
}[] = [
  {
    feature: 'Lihat katalog program & jadwal',
    super_admin: true,
    operator: true,
    instruktur: true,
    peserta: true,
  },
  {
    feature: 'Daftar kursus & kirim bukti bayar',
    super_admin: true,
    operator: true,
    instruktur: true,
    peserta: true,
  },
  {
    feature: 'Lihat daftar peserta terverifikasi',
    super_admin: true,
    operator: true,
    instruktur: true,
    peserta: false,
  },
  {
    feature: 'Verifikasi pembayaran & ubah status',
    super_admin: true,
    operator: true,
    instruktur: false,
    peserta: false,
  },
  {
    feature: 'Ekspor rekap Excel / CSV',
    super_admin: true,
    operator: true,
    instruktur: true,
    peserta: false,
  },
  {
    feature: 'Kelola program & hapus pendaftaran',
    super_admin: true,
    operator: false,
    instruktur: false,
    peserta: false,
  },
  {
    feature: 'Atur peran multi-user & pengaturan sistem',
    super_admin: true,
    operator: false,
    instruktur: false,
    peserta: false,
  },
];

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function LoginView({
  institutionName,
  schoolLogo,
  isSignedIn,
  userDisplayName,
  userEmail,
  role,
  isSuperAdmin,
  isOperatorOrAbove,
  isInstructorOrAbove,
  pendingInvite,
  accountInactive,
  signingIn,
  error,
  errorCode,
  onSignIn,
  onLogOut,
  onNavigate,
}: LoginViewProps) {
  const [selectedRoleTab, setSelectedRoleTab] = useState<UserRole>(
    isSignedIn ? role : 'super_admin'
  );
  const [domainCopied, setDomainCopied] = useState(false);

  useEffect(() => {
    if (isSignedIn) {
      setSelectedRoleTab(role);
    }
  }, [isSignedIn, role]);

  const currentHost =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '';

  const primaryAction: { label: string; view: AppView } = isSuperAdmin
    ? { label: 'Buka Kelola Pengguna', view: 'users' }
    : isOperatorOrAbove
      ? { label: 'Buka Data Pendaftar', view: 'registrations' }
      : isInstructorOrAbove
        ? { label: 'Lihat Peserta Kelas', view: 'registrations' }
        : { label: 'Lihat Pendaftaran Saya', view: 'registrations' };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-medium text-blue-700">Autentikasi &amp; Hak Akses</p>
          <h1 className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight">
            Login Multi-User — {institutionName}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Masuk atau ganti akun Google sesuai peran Anda untuk mengakses fitur pendaftaran, verifikasi pembayaran, daftar kelas, atau pengelolaan sistem.
          </p>
        </div>
        <SchoolLogo
          src={schoolLogo}
          alt={`Logo ${institutionName}`}
          className="w-14 h-14 border border-slate-200 bg-white p-1.5 rounded-xl shrink-0"
        />
      </section>

      {error && (
        <div className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3.5 space-y-2.5">
          <div>{error}</div>
          {errorCode === 'auth/unauthorized-domain' && currentHost && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-200/80">
              <code className="px-2 py-1 text-xs font-mono bg-white border border-rose-200 rounded text-slate-900 break-all">
                {currentHost}
              </code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(currentHost);
                    setDomainCopied(true);
                    window.setTimeout(() => setDomainCopied(false), 2000);
                  } catch {
                    // abaikan
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-800 bg-white border border-rose-300 hover:bg-rose-100 rounded-md cursor-pointer"
              >
                {domainCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Domain Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Salin Domain
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Grid: Sign-In / Active Session + Role Preview Tabs */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Login / Active Account Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6">
          {isSignedIn ? (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                Sesi Aktif Saat Ini
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-1.5">
                <div className="text-base font-semibold text-slate-900 truncate">
                  {userDisplayName || userEmail}
                </div>
                <div className="text-xs text-slate-500 truncate">{userEmail}</div>
                <div className="pt-2 flex items-center justify-between text-xs border-t border-slate-200/80 mt-2">
                  <span className="text-slate-500">Peran Aktif</span>
                  <span className={`font-semibold ${USER_ROLE_LABELS[role].badgeClass}`}>
                    {USER_ROLE_LABELS[role].label}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Status Akses</span>
                  <span
                    className={`font-medium ${
                      accountInactive
                        ? 'text-amber-700'
                        : pendingInvite && role === 'peserta'
                          ? 'text-blue-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {accountInactive
                      ? 'Dinonaktifkan'
                      : pendingInvite && role === 'peserta'
                        ? 'Menunggu Aktivasi Staff'
                        : 'Aktif'}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                {USER_ROLE_LABELS[role].description}
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate(primaryAction.view)}
                  className="w-full h-10 px-4 flex items-center justify-center gap-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {primaryAction.label}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void onSignIn()}
                    className="h-10 px-3 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    {signingIn ? 'Membuka…' : 'Ganti Akun'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void onLogOut()}
                    className="h-10 px-3 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    Keluar
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-slate-900">
                  Masuk dengan Akun Google
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sistem akan menampilkan pemilih akun Google agar Anda bisa langsung login sebagai Super Admin, Operator, Instruktur, atau Peserta.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void onSignIn()}
                disabled={signingIn}
                className="w-full h-11 px-4 flex items-center justify-center gap-3 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg text-sm font-medium text-slate-800 transition-colors cursor-pointer"
              >
                <GoogleIcon />
                {signingIn ? 'Membuka pemilih akun Google…' : 'Lanjutkan dengan Akun Google'}
              </button>

              <div className="bg-slate-50 border border-slate-200/70 rounded-lg p-3.5 space-y-1.5 text-xs text-slate-600">
                <div className="font-semibold text-slate-800">
                  Cara Kerja Login Multi-User
                </div>
                <ol className="list-decimal list-inside space-y-1 leading-relaxed text-[11px]">
                  <li>Pengguna baru otomatis mendapat peran <strong>Peserta</strong>.</li>
                  <li>Super Admin mencatat atau mengaktifkan email staff di menu <strong>Kelola Pengguna</strong>.</li>
                  <li>Gunakan tombol Google di atas kapan saja untuk berpindah akun.</li>
                </ol>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Semua hak akses diverifikasi langsung oleh aturan keamanan database berdasarkan email Google terverifikasi Anda.
            </span>
          </div>
        </div>

        {/* Right: Interactive Role Tabs */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="border-b border-slate-200 px-3 sm:px-6 overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 -mb-px" role="tablist" aria-label="Pilih peran akses">
              {ROLE_ORDER.map((r) => {
                const isSelected = selectedRoleTab === r;
                return (
                  <button
                    key={r}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedRoleTab(r)}
                    className={`px-3.5 py-3.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'border-blue-700 text-blue-700'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {USER_ROLE_LABELS[r].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-6 space-y-5 flex-1">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className={`text-lg font-semibold ${USER_ROLE_LABELS[selectedRoleTab].badgeClass}`}>
                  {USER_ROLE_LABELS[selectedRoleTab].label}
                </h3>
                {isSignedIn && role === selectedRoleTab && (
                  <span className="text-xs font-medium text-emerald-700">
                    Peran Anda saat ini
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                {USER_ROLE_LABELS[selectedRoleTab].description}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-700">
                Menu yang Dapat Diakses
              </div>
              <ul className="space-y-2">
                {ROLE_MENUS[selectedRoleTab].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-xs text-slate-500">
                {selectedRoleTab === 'peserta'
                  ? 'Langsung aktif setelah login dengan akun Google.'
                  : 'Diaktifkan oleh Super Admin melalui menu Kelola Pengguna.'}
              </div>
              {isSuperAdmin ? (
                <button
                  type="button"
                  onClick={() => onNavigate('users')}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
                  Kelola Pengguna
                </button>
              ) : (
                !isSignedIn && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void onSignIn()}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Masuk Sekarang
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Permission Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Matriks Hak Akses Multi-User
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ringkasan perbandingan kewenangan setiap peran di dalam sistem {institutionName}.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                <th className="py-3 pl-4 pr-3 sm:px-6 sticky left-0 bg-white z-10 min-w-[160px]">Fitur Sistem</th>
                <th className="py-3 px-3 sm:px-4 text-center whitespace-nowrap">Super Admin</th>
                <th className="py-3 px-3 sm:px-4 text-center whitespace-nowrap">Operator</th>
                <th className="py-3 px-3 sm:px-4 text-center whitespace-nowrap">Instruktur</th>
                <th className="py-3 pl-3 pr-4 sm:px-6 text-center whitespace-nowrap">Peserta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70">
                  <td className="py-3 pl-4 pr-3 sm:px-6 text-slate-800 sticky left-0 bg-white z-10">{row.feature}</td>
                  {ROLE_ORDER.map((r) => (
                    <td key={r} className="py-3 px-3 sm:px-4 text-center">
                      {row[r] ? (
                        <Check className="w-4 h-4 text-emerald-600 inline-block" aria-label="Diizinkan" />
                      ) : (
                        <Minus className="w-4 h-4 text-slate-300 inline-block" aria-label="Tidak diizinkan" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
