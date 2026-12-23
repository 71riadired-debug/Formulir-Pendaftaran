import { useState } from 'react';
import { Check, Copy, ShieldCheck, Users, X } from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import { USER_ROLE_LABELS, type UserRole } from '../types';

interface LoginModalProps {
  open: boolean;
  institutionName: string;
  schoolLogo?: string;
  signingIn: boolean;
  error?: string | null;
  errorCode?: string | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
}

const ROLE_ORDER: UserRole[] = ['super_admin', 'operator', 'instruktur', 'peserta'];

export function LoginModal({
  open,
  institutionName,
  schoolLogo,
  signingIn,
  error,
  errorCode,
  onClose,
  onSignIn,
}: LoginModalProps) {
  const [domainCopied, setDomainCopied] = useState(false);
  if (!open) return null;

  const currentHost =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg">
        <div className="p-6 pb-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <SchoolLogo
              src={schoolLogo}
              alt={`Logo ${institutionName}`}
              className="w-12 h-12 border border-slate-100 p-1 rounded-lg"
            />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Masuk Multi-User — {institutionName}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih akun Google sesuai peran Anda untuk mengakses sistem.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela login"
            className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-2">
              <div>{error}</div>
              {errorCode === 'auth/unauthorized-domain' && currentHost && (
                <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-rose-200/80">
                  <code className="px-2 py-0.5 text-[11px] font-mono bg-white border border-rose-200 rounded text-slate-900 break-all">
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
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-rose-800 bg-white border border-rose-300 hover:bg-rose-100 rounded cursor-pointer"
                  >
                    {domainCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Salin Domain
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Official-style Google Sign-In Button */}
          <button
            type="button"
            onClick={() => void onSignIn()}
            disabled={signingIn}
            className="w-full h-11 px-4 flex items-center justify-center gap-3 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-lg text-sm font-medium text-slate-800 transition-colors cursor-pointer"
          >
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
            {signingIn ? 'Membuka pemilih akun Google…' : 'Lanjutkan dengan Akun Google'}
          </button>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              Peran Akses yang Didukung
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ROLE_ORDER.map((r) => (
                <div
                  key={r}
                  className="bg-slate-50 border border-slate-200/70 rounded-lg p-3 space-y-0.5"
                >
                  <div className={`text-xs font-semibold ${USER_ROLE_LABELS[r].badgeClass}`}>
                    {USER_ROLE_LABELS[r].label}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {USER_ROLE_LABELS[r].description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-500">
            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Pengguna baru otomatis masuk sebagai <strong>Peserta</strong>. Super Admin dapat mengangkat akun menjadi Operator atau Instruktur melalui menu <strong>Kelola Pengguna</strong>.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
