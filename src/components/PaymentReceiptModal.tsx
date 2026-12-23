import { CheckCircle2, Printer, X } from 'lucide-react';
import { SchoolLogo } from './SchoolLogo';
import {
  formatRupiah,
  PAYMENT_STATUS_META,
  REGISTRATION_STATUS_META,
} from '../lib/validation';
import type { Registration, RegistrationConfig } from '../types';

export interface PrintableReceiptData {
  registrationCode: string;
  fullName: string;
  email: string;
  phone: string;
  educationLevel?: string;
  city?: string;
  courseTitle: string;
  cohortName: string;
  feeIdr: number;
  status: Registration['status'];
  paymentStatus: Registration['paymentStatus'];
  paymentMethod?: string;
  paymentRef?: string;
  paymentNotes?: string;
  adminNotes?: string;
  createdAtText?: string;
}

interface PaymentReceiptModalProps {
  data: PrintableReceiptData | null;
  config: RegistrationConfig | null;
  schoolLogo?: string;
  onClose: () => void;
}

function terbilangSegment(n: number): string {
  const satuan = [
    '',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
    'Sepuluh',
    'Sebelas',
  ];
  if (n < 12) return satuan[n];
  if (n < 20) return `${terbilangSegment(n - 10)} Belas`;
  if (n < 100) {
    const rest = n % 10;
    return `${terbilangSegment(Math.floor(n / 10))} Puluh${rest ? ` ${terbilangSegment(rest)}` : ''}`;
  }
  if (n < 200) return `Seratus${n - 100 ? ` ${terbilangSegment(n - 100)}` : ''}`;
  if (n < 1000) {
    const rest = n % 100;
    return `${terbilangSegment(Math.floor(n / 100))} Ratus${rest ? ` ${terbilangSegment(rest)}` : ''}`;
  }
  if (n < 2000) return `Seribu${n - 1000 ? ` ${terbilangSegment(n - 1000)}` : ''}`;
  if (n < 1_000_000) {
    const rest = n % 1000;
    return `${terbilangSegment(Math.floor(n / 1000))} Ribu${rest ? ` ${terbilangSegment(rest)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const rest = n % 1_000_000;
    return `${terbilangSegment(Math.floor(n / 1_000_000))} Juta${rest ? ` ${terbilangSegment(rest)}` : ''}`;
  }
  return String(n);
}

function toTerbilangRupiah(amount: number): string {
  const safe = Math.max(0, Math.floor(Number(amount) || 0));
  if (safe === 0) return 'Nol Rupiah';
  return `${terbilangSegment(safe)} Rupiah`;
}

export function PaymentReceiptModal({
  data,
  config,
  schoolLogo,
  onClose,
}: PaymentReceiptModalProps) {
  if (!data) return null;

  const institutionName = config?.institutionName || 'LokaKomputer';
  const printDate = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const statusMeta = REGISTRATION_STATUS_META[data.status];
  const paymentMeta = PAYMENT_STATUS_META[data.paymentStatus];
  const isPaid = data.paymentStatus === 'lunas' || data.status === 'terverifikasi';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl border border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Screen-only Action Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3 sticky top-0 z-10 print:hidden">
          <div className="text-xs font-semibold text-slate-700 truncate">
            Pratinjau Bukti Pembayaran
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau cetak"
              className="p-2 text-slate-500 hover:bg-slate-200/70 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div id="printable-receipt" className="p-6 sm:p-8 space-y-6 bg-white text-slate-900">
          {/* Kop Lembaga */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b-2 border-slate-900">
            <div className="flex items-center gap-3.5">
              <SchoolLogo
                src={schoolLogo}
                alt={`Logo ${institutionName}`}
                className="w-14 h-14 border border-slate-200 p-1 rounded-lg"
              />
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900">
                  {institutionName}
                </h2>
                <p className="text-xs text-slate-600">
                  {config?.academicYear || 'Periode Pendaftaran 2027'}
                </p>
                {config && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {config.contactWhatsapp} · {config.supportEmail}
                  </p>
                )}
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-xs font-bold tracking-wider uppercase text-blue-700">
                Bukti Pembayaran
              </div>
              <div className="font-mono text-xs text-slate-700 mt-0.5">
                KW-{data.registrationCode}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Tanggal Cetak: {printDate}
              </div>
            </div>
          </div>

          {/* Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              {isPaid && <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />}
              <span className="text-slate-600">Status Pembayaran:</span>
              <span className={`font-bold uppercase tracking-wide ${paymentMeta.textClass}`}>
                {paymentMeta.label}
              </span>
            </div>
            <div>
              <span className="text-slate-600">Pendaftaran: </span>
              <span className={`font-semibold ${statusMeta.textClass}`}>
                {statusMeta.label}
              </span>
            </div>
          </div>

          {/* Data Peserta & Transaksi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                Data Peserta
              </div>
              <dl className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Nama Lengkap</dt>
                  <dd className="font-semibold text-slate-900 text-right">{data.fullName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="text-slate-800 text-right break-all">{data.email}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">No. HP / WA</dt>
                  <dd className="font-mono text-slate-800 text-right">{data.phone}</dd>
                </div>
                {data.educationLevel && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Pendidikan</dt>
                    <dd className="text-slate-800 text-right">{data.educationLevel}</dd>
                  </div>
                )}
                {data.city && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Domisili</dt>
                    <dd className="text-slate-800 text-right">{data.city}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                Rincian Transaksi
              </div>
              <dl className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Kode Registrasi</dt>
                  <dd className="font-mono font-semibold text-slate-900 text-right">
                    {data.registrationCode}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Metode Bayar</dt>
                  <dd className="text-slate-800 text-right">
                    {data.paymentMethod || 'Transfer Bank'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">No. Referensi</dt>
                  <dd className="font-mono text-slate-800 text-right break-all">
                    {data.paymentRef || '—'}
                  </dd>
                </div>
                {data.createdAtText && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Tanggal Daftar</dt>
                    <dd className="text-slate-800 text-right">{data.createdAtText}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>

          {/* Itemized Fee Table */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-semibold">Uraian Pembayaran</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Nominal</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{data.courseTitle}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Gelombang: {data.cohortName}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {formatRupiah(data.feeIdr)}
                  </td>
                </tr>
                <tr className="bg-slate-50 font-semibold">
                  <td className="py-3 px-4 text-slate-900">Total Biaya Kursus</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-sm text-slate-900 whitespace-nowrap">
                    {formatRupiah(data.feeIdr)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Terbilang */}
          <div className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
            <span className="text-slate-500">Terbilang: </span>
            <span className="font-semibold italic text-slate-900">
              # {toTerbilangRupiah(data.feeIdr)} #
            </span>
          </div>

          {(data.paymentNotes || data.adminNotes) && (
            <div className="space-y-2 text-xs border-t border-slate-100 pt-4">
              {data.paymentNotes && (
                <div>
                  <span className="font-semibold text-slate-700">Catatan Peserta: </span>
                  <span className="text-slate-600">{data.paymentNotes}</span>
                </div>
              )}
              {data.adminNotes && (
                <div>
                  <span className="font-semibold text-slate-700">Catatan Verifikator: </span>
                  <span className="text-slate-600">{data.adminNotes}</span>
                </div>
              )}
            </div>
          )}

          {/* Tanda Tangan */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 text-xs">
            <div className="text-[11px] text-slate-500 max-w-sm leading-relaxed">
              {isPaid
                ? 'Dokumen ini merupakan bukti pembayaran resmi yang telah diverifikasi secara elektronik oleh sistem.'
                : 'Dokumen ini merupakan ringkasan tagihan/pendaftaran. Status lunas berlaku setelah diverifikasi oleh admin atau operator.'}
            </div>
            <div className="text-center sm:w-52 shrink-0">
              <div className="text-slate-600">{printDate}</div>
              <div className="text-slate-500 text-[11px] mt-0.5">Bagian Administrasi</div>
              <div className="h-12 flex items-center justify-center">
                {isPaid && (
                  <span className="px-2.5 py-0.5 border border-emerald-600 text-emerald-700 font-mono text-[10px] font-bold uppercase tracking-wider rounded">
                    Terverifikasi
                  </span>
                )}
              </div>
              <div className="border-t border-slate-400 pt-1 font-semibold text-slate-900">
                {institutionName}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
