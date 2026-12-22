import type {
  CohortMode,
  CohortStatus,
  CourseCategory,
  CourseLevel,
  EducationLevel,
  PaymentMethod,
  PaymentStatus,
  RegistrationStatus,
} from '../types';

export const BLUEPRINT_LIMITS = {
  codeMax: 24,
  codePattern: /^[A-Z0-9\-]+$/,
  titleMin: 3,
  titleMax: 120,
  descriptionMin: 10,
  descriptionMax: 1200,
  syllabusMin: 5,
  syllabusMax: 1000,
  imageUrlMax: 400,
  batchNameMax: 80,
  instructorMax: 100,
  scheduleMax: 120,
  locationMax: 160,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  fullNameMin: 2,
  fullNameMax: 120,
  emailMax: 160,
  emailPattern: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  phoneMin: 8,
  phoneMax: 24,
  phonePattern: /^[0-9+\-\s]+$/,
  occupationMax: 80,
  cityMin: 2,
  cityMax: 80,
  motivationMax: 500,
  paymentRefMax: 80,
  paymentNotesMax: 400,
  adminNotesMax: 500,
  auditSummaryMax: 400,
};

export const COURSE_CATEGORIES: CourseCategory[] = [
  'Perkantoran',
  'Pemrograman',
  'Desain Grafis',
  'Data & Analitik',
  'Jaringan',
];

export const COURSE_LEVELS: CourseLevel[] = ['Pemula', 'Menengah', 'Lanjutan'];

export const COHORT_MODES: CohortMode[] = ['Online Live', 'Tatap Muka', 'Hybrid'];

export const EDUCATION_LEVELS: EducationLevel[] = [
  'SMP/Sederajat',
  'SMA/SMK',
  'D3',
  'S1',
  'S2/Lainnya',
];

export const PAYMENT_METHODS: Exclude<PaymentMethod, ''>[] = [
  'Transfer Bank',
  'Virtual Account',
  'QRIS',
];

export const REGISTRATION_STATUS_META: Record<
  RegistrationStatus,
  { label: string; colorClass: string; textClass: string; description: string }
> = {
  menunggu_pembayaran: {
    label: 'Menunggu Pembayaran',
    colorClass: 'bg-amber-50 border-amber-200',
    textClass: 'text-amber-800',
    description: 'Formulir diterima, peserta perlu mengirim referensi pembayaran.',
  },
  menunggu_verifikasi: {
    label: 'Menunggu Verifikasi',
    colorClass: 'bg-sky-50 border-sky-200',
    textClass: 'text-sky-800',
    description: 'Bukti/kode referensi telah dikirim dan sedang ditinjau admin.',
  },
  terverifikasi: {
    label: 'Terverifikasi',
    colorClass: 'bg-emerald-50 border-emerald-200',
    textClass: 'text-emerald-800',
    description: 'Pembayaran lunas dan peserta resmi terdaftar pada gelombang kelas.',
  },
  daftar_tunggu: {
    label: 'Daftar Tunggu',
    colorClass: 'bg-slate-100 border-slate-300',
    textClass: 'text-slate-700',
    description: 'Kuota gelombang penuh, peserta ditempatkan pada antrean prioritas.',
  },
  ditolak: {
    label: 'Ditolak',
    colorClass: 'bg-rose-50 border-rose-200',
    textClass: 'text-rose-800',
    description: 'Pendaftaran atau bukti pembayaran belum memenuhi persyaratan.',
  },
  dibatalkan: {
    label: 'Dibatalkan',
    colorClass: 'bg-slate-100 border-slate-200',
    textClass: 'text-slate-600',
    description: 'Pendaftaran dibatalkan oleh peserta atau administrator.',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; textClass: string }
> = {
  belum_bayar: { label: 'Belum Bayar', textClass: 'text-amber-700' },
  menunggu_verifikasi: { label: 'Menunggu Cek', textClass: 'text-sky-700' },
  lunas: { label: 'Lunas', textClass: 'text-emerald-700' },
  ditolak: { label: 'Ditolak', textClass: 'text-rose-700' },
};

export const COHORT_STATUS_META: Record<
  CohortStatus,
  { label: string; textClass: string }
> = {
  dibuka: { label: 'Dibuka', textClass: 'text-emerald-700' },
  penuh: { label: 'Penuh', textClass: 'text-amber-700' },
  berlangsung: { label: 'Berlangsung', textClass: 'text-sky-700' },
  selesai: { label: 'Selesai', textClass: 'text-slate-600' },
  ditutup: { label: 'Ditutup', textClass: 'text-rose-700' },
};

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function generateRegistrationCode(courseCode: string): string {
  const clean = (courseCode || 'KRS').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 5);
  const now = new Date();
  const ym = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `LK-${clean}-${ym}-${rand}`;
}

export function escapeCsvCell(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
