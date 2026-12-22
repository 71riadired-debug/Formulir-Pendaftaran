import * as XLSX from 'xlsx';
import {
  DEFAULT_CONFIG,
  INITIAL_SEED_COHORTS,
  INITIAL_SEED_COURSES,
} from './seedData';
import type { Registration } from '../types';

const NOW_ISO = new Date().toISOString();

function autoColumnWidths(rows: (string | number | boolean)[][]): { wch: number }[] {
  if (rows.length === 0) return [];
  const colCount = Math.max(...rows.map((r) => r.length));
  const widths: { wch: number }[] = [];
  for (let c = 0; c < colCount; c++) {
    let maxLen = 12;
    for (let r = 0; r < rows.length; r++) {
      const val = rows[r][c];
      const len = val === undefined || val === null ? 0 : String(val).length;
      if (len > maxLen) maxLen = len;
    }
    widths.push({ wch: Math.min(maxLen + 3, 46) });
  }
  return widths;
}

function appendSheet(
  wb: XLSX.WorkBook,
  name: string,
  rows: (string | number | boolean)[][]
) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = autoColumnWidths(rows);
  XLSX.utils.book_append_sheet(wb, ws, name);
}

/**
 * Menghasilkan file Excel (.xlsx) lengkap berisi 6 tab siap unggah ke Google Sheets
 * atau dipakai langsung sebagai template lokal manajemen pendaftaran kursus komputer.
 */
export function downloadDatabaseExcelTemplate(includeSampleRows = true): void {
  const wb = XLSX.utils.book_new();

  // Tab 1: Panduan
  const guideRows: (string | number | boolean)[][] = [
    ['PANDUAN TEMPLATE DATABASE PENDAFTARAN KURSUS KOMPUTER — LOKAKOMPUTER'],
    [''],
    ['Langkah Menggunakan di Google Sheets & Apps Script:'],
    ['1. Unggah file .xlsx ini ke Google Drive Anda.'],
    ['2. Klik kanan file lalu pilih Buka dengan -> Google Sheets (lalu Simpan sebagai Google Sheets).'],
    ['3. Klik menu Ekstensi -> Apps Script, tempel kode Code.gs dari aplikasi, lalu Deploy sebagai Web App.'],
    ['4. Jangan ubah nama tab (Courses, Cohorts, Registrations, Config, AuditLogs) atau urutan nama kolom pada baris 1.'],
    [''],
    ['Daftar Tab Database:', 'Fungsi Utama', 'Keterangan'],
    ['Courses', 'Master program kursus komputer', 'Kode, kategori, level, jumlah pertemuan, biaya, silabus'],
    ['Cohorts', 'Gelombang & jadwal kelas', 'Terhubung ke Courses lewat kolom courseId'],
    ['Registrations', 'Data pendaftar peserta', 'Terhubung ke Courses & Cohorts, memuat status pembayaran'],
    ['Config', 'Pengaturan global lembaga', 'Hanya 1 baris (key = default) untuk rekening & status buka'],
    ['AuditLogs', 'Riwayat aktivitas admin', 'Log otomatis setiap perubahan data oleh administrator'],
    [''],
    ['Nilai Enum yang Valid:', 'Kolom', 'Pilihan Nilai'],
    ['Kategori Kursus', 'Courses.category', 'Perkantoran | Pemrograman | Desain Grafis | Data & Analitik | Jaringan'],
    ['Tingkat Kursus', 'Courses.level', 'Pemula | Menengah | Lanjutan'],
    ['Moda Belajar', 'Cohorts.mode', 'Online Live | Tatap Muka | Hybrid'],
    ['Status Gelombang', 'Cohorts.status', 'dibuka | penuh | berlangsung | selesai | ditutup'],
    ['Pendidikan', 'Registrations.educationLevel', 'SMP/Sederajat | SMA/SMK | D3 | S1 | S2/Lainnya'],
    ['Status Pendaftaran', 'Registrations.status', 'menunggu_pembayaran | menunggu_verifikasi | terverifikasi | daftar_tunggu | ditolak | dibatalkan'],
    ['Status Pembayaran', 'Registrations.paymentStatus', 'belum_bayar | menunggu_verifikasi | lunas | ditolak'],
    ['Metode Pembayaran', 'Registrations.paymentMethod', 'Transfer Bank | Virtual Account | QRIS'],
  ];
  appendSheet(wb, 'Panduan', guideRows);

  // Tab 2: Courses
  const courseHeaders = [
    'id', 'code', 'title', 'category', 'level', 'durationWeeks',
    'sessionsCount', 'feeIdr', 'description', 'syllabusSummary',
    'imageUrl', 'isActive', 'createdBy', 'createdAt', 'updatedAt',
  ];
  const courseRows: (string | number | boolean)[][] = [courseHeaders];
  if (includeSampleRows) {
    for (const c of INITIAL_SEED_COURSES) {
      courseRows.push([
        c.id,
        c.code,
        c.title,
        c.category,
        c.level,
        c.durationWeeks,
        c.sessionsCount,
        c.feeIdr,
        c.description,
        c.syllabusSummary,
        c.imageUrl,
        c.isActive,
        'admin',
        NOW_ISO,
        NOW_ISO,
      ]);
    }
  }
  appendSheet(wb, 'Courses', courseRows);

  // Tab 3: Cohorts
  const cohortHeaders = [
    'id', 'courseId', 'courseTitle', 'batchName', 'instructorName',
    'mode', 'scheduleText', 'startDate', 'endDate', 'capacity',
    'enrolledCount', 'status', 'meetingLocation', 'createdBy',
    'createdAt', 'updatedAt',
  ];
  const cohortRows: (string | number | boolean)[][] = [cohortHeaders];
  if (includeSampleRows) {
    for (const ch of INITIAL_SEED_COHORTS) {
      cohortRows.push([
        ch.id,
        ch.courseId,
        ch.courseTitle,
        ch.batchName,
        ch.instructorName,
        ch.mode,
        ch.scheduleText,
        ch.startDate,
        ch.endDate,
        ch.capacity,
        ch.enrolledCount,
        ch.status,
        ch.meetingLocation,
        'admin',
        NOW_ISO,
        NOW_ISO,
      ]);
    }
  }
  appendSheet(wb, 'Cohorts', cohortRows);

  // Tab 4: Registrations
  const regHeaders = [
    'id', 'registrationCode', 'applicantUid', 'courseId', 'courseTitle',
    'cohortId', 'cohortName', 'feeIdr', 'fullName', 'email', 'phone',
    'educationLevel', 'occupation', 'city', 'motivation', 'status',
    'paymentStatus', 'paymentMethod', 'paymentRef', 'paymentNotes',
    'adminNotes', 'createdAt', 'updatedAt',
  ];
  const regRows: (string | number | boolean)[][] = [regHeaders];
  if (includeSampleRows) {
    regRows.push([
      'reg-contoh-01',
      'LK-OFF10-2701-AB12',
      'uid-contoh-01',
      'crs-office-admin',
      'Administrasi Perkantoran & Excel Lanjutan',
      'coh-off-b12',
      'Gelombang 12 — Pagi',
      850000,
      'Budi Santoso (Contoh)',
      'budi@contoh.id',
      '081234567890',
      'SMA/SMK',
      'Staf Administrasi',
      'Jakarta Selatan',
      'Meningkatkan keterampilan rumus Excel dan pelaporan.',
      'menunggu_pembayaran',
      'belum_bayar',
      '',
      '',
      '',
      'Hapus baris contoh ini sebelum digunakan secara produksi.',
      NOW_ISO,
      NOW_ISO,
    ]);
  }
  appendSheet(wb, 'Registrations', regRows);

  // Tab 5: Config
  const configHeaders = [
    'key', 'institutionName', 'academicYear', 'bankName',
    'bankAccountNumber', 'bankAccountHolder', 'contactWhatsapp',
    'supportEmail', 'registrationOpen', 'updatedBy', 'updatedAt',
  ];
  const configRows: (string | number | boolean)[][] = [
    configHeaders,
    [
      'default',
      DEFAULT_CONFIG.institutionName,
      DEFAULT_CONFIG.academicYear,
      DEFAULT_CONFIG.bankName,
      DEFAULT_CONFIG.bankAccountNumber,
      DEFAULT_CONFIG.bankAccountHolder,
      DEFAULT_CONFIG.contactWhatsapp,
      DEFAULT_CONFIG.supportEmail,
      DEFAULT_CONFIG.registrationOpen,
      'system',
      NOW_ISO,
    ],
  ];
  appendSheet(wb, 'Config', configRows);

  // Tab 6: AuditLogs
  const logHeaders = [
    'id', 'actorUid', 'actorEmail', 'action',
    'targetType', 'targetId', 'summary', 'createdAt',
  ];
  const logRows: (string | number | boolean)[][] = [logHeaders];
  if (includeSampleRows) {
    logRows.push([
      'log-contoh-01',
      'system',
      'admin@lokakomputer.id',
      'INIT_TEMPLATE',
      'config',
      'default',
      'Inisialisasi template workbook Excel manajemen pendaftaran kursus komputer.',
      NOW_ISO,
    ]);
  }
  appendSheet(wb, 'AuditLogs', logRows);

  const fileName = includeSampleRows
    ? 'Template-Database-LokaKomputer.xlsx'
    : 'Template-Kosong-LokaKomputer.xlsx';
  XLSX.writeFile(wb, fileName);
}

/**
 * Mengekspor daftar pendaftaran aktual dari aplikasi ke file Excel (.xlsx).
 */
export function exportRegistrationsToExcel(registrations: Registration[]): void {
  const wb = XLSX.utils.book_new();
  const headers = [
    'Kode Registrasi',
    'Nama Lengkap',
    'Email',
    'Telepon',
    'Pendidikan',
    'Pekerjaan',
    'Kota',
    'Program Kursus',
    'Gelombang',
    'Biaya (IDR)',
    'Status Pendaftaran',
    'Status Pembayaran',
    'Metode Pembayaran',
    'Referensi Bayar',
    'Catatan Peserta',
    'Catatan Admin',
  ];
  const rows: (string | number | boolean)[][] = [headers];
  for (const r of registrations) {
    rows.push([
      r.registrationCode,
      r.fullName,
      r.email,
      r.phone,
      r.educationLevel,
      r.occupation || '',
      r.city,
      r.courseTitle,
      r.cohortName,
      r.feeIdr,
      r.status,
      r.paymentStatus,
      r.paymentMethod || '',
      r.paymentRef || '',
      r.paymentNotes || '',
      r.adminNotes || '',
    ]);
  }
  appendSheet(wb, 'Data Pendaftar', rows);
  XLSX.writeFile(wb, 'Rekap-Pendaftar-LokaKomputer.xlsx');
}
