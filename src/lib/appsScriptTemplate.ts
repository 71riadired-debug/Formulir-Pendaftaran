import codeGsRaw from '../../google-apps-script/Code.gs?raw';

export const CODE_GS_CONTENT: string = codeGsRaw;

export interface SheetTabSchema {
  tabName: string;
  purpose: string;
  columns: string[];
  sampleRow: string[];
}

export const GOOGLE_SHEET_SCHEMA: SheetTabSchema[] = [
  {
    tabName: 'Courses',
    purpose: 'Master katalog program kursus komputer, biaya, level, dan ringkasan silabus.',
    columns: [
      'id', 'code', 'title', 'category', 'level', 'durationWeeks',
      'sessionsCount', 'feeIdr', 'description', 'syllabusSummary',
      'imageUrl', 'isActive', 'createdBy', 'createdAt', 'updatedAt',
    ],
    sampleRow: [
      'crs-office-admin', 'OFF-101', 'Administrasi Perkantoran & Excel Lanjutan',
      'Perkantoran', 'Pemula', '6', '12', '850000',
      'Pelatihan pengolahan dokumen dan Excel siap kerja.',
      'Word · XLOOKUP · PivotTable · Presentasi bisnis',
      '', 'true', 'admin', '2027-01-01T00:00:00Z', '2027-01-01T00:00:00Z',
    ],
  },
  {
    tabName: 'Cohorts',
    purpose: 'Jadwal gelombang pelaksanaan kelas, instruktur, moda belajar, dan kuota.',
    columns: [
      'id', 'courseId', 'courseTitle', 'batchName', 'instructorName',
      'mode', 'scheduleText', 'startDate', 'endDate', 'capacity',
      'enrolledCount', 'status', 'meetingLocation', 'createdBy',
      'createdAt', 'updatedAt',
    ],
    sampleRow: [
      'coh-off-b12', 'crs-office-admin', 'Administrasi Perkantoran & Excel Lanjutan',
      'Gelombang 12 — Pagi', 'Rendra Pratama, S.Kom', 'Hybrid',
      'Selasa & Kamis · 09.00 – 11.30 WIB', '2027-01-12', '2027-02-20',
      '20', '8', 'dibuka', 'Ruang Lab A2 / Zoom Live', 'admin',
      '2027-01-01T00:00:00Z', '2027-01-01T00:00:00Z',
    ],
  },
  {
    tabName: 'Registrations',
    purpose: 'Data pendaftar peserta lengkap dengan kode unik, status verifikasi, dan bukti bayar.',
    columns: [
      'id', 'registrationCode', 'applicantUid', 'courseId', 'courseTitle',
      'cohortId', 'cohortName', 'feeIdr', 'fullName', 'email', 'phone',
      'educationLevel', 'occupation', 'city', 'motivation', 'status',
      'paymentStatus', 'paymentMethod', 'paymentRef', 'paymentNotes',
      'adminNotes', 'createdAt', 'updatedAt',
    ],
    sampleRow: [
      'reg-contoh-01', 'LK-OFF10-2701-AB12', 'uid-peserta-1',
      'crs-office-admin', 'Administrasi Perkantoran & Excel Lanjutan',
      'coh-off-b12', 'Gelombang 12 — Pagi', '850000',
      'Budi Santoso', 'budi@contoh.id', '081234567890',
      'SMA/SMK', 'Staf Admin', 'Jakarta', 'Meningkatkan skill Excel',
      'menunggu_pembayaran', 'belum_bayar', '', '', '', '',
      '2027-01-02T03:00:00Z', '2027-01-02T03:00:00Z',
    ],
  },
  {
    tabName: 'Config',
    purpose: 'Konfigurasi global lembaga, periode akademik, rekening resmi, dan buka/tutup pendaftaran.',
    columns: [
      'key', 'institutionName', 'academicYear', 'bankName',
      'bankAccountNumber', 'bankAccountHolder', 'contactWhatsapp',
      'supportEmail', 'registrationOpen', 'updatedBy', 'updatedAt',
    ],
    sampleRow: [
      'default', 'LokaKomputer', '2027 · Periode Ganjil', 'Bank Mandiri',
      '124-00-0987654-3', 'LKP LokaKomputer Nusantara', '0812-3456-7890',
      'pendaftaran@lokakomputer.id', 'true', 'system', '2027-01-01T00:00:00Z',
    ],
  },
  {
    tabName: 'AuditLogs',
    purpose: 'Catatan historis aktivitas perubahan katalog dan verifikasi oleh administrator.',
    columns: [
      'id', 'actorUid', 'actorEmail', 'action',
      'targetType', 'targetId', 'summary', 'createdAt',
    ],
    sampleRow: [
      'log-contoh-01', 'uid-admin', 'admin@lokakomputer.id',
      'UPDATE_REGISTRATION', 'registration', 'reg-contoh-01',
      'LK-OFF10-2701-AB12 diubah ke status "terverifikasi".',
      '2027-01-02T04:00:00Z',
    ],
  },
];
