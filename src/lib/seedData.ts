import type { CohortMode, CohortStatus, CourseCategory, CourseLevel } from '../types';

export interface SeedCourse {
  id: string;
  code: string;
  title: string;
  category: CourseCategory;
  level: CourseLevel;
  durationWeeks: number;
  sessionsCount: number;
  feeIdr: number;
  description: string;
  syllabusSummary: string;
  imageUrl: string;
  isActive: boolean;
}

export interface SeedCohort {
  id: string;
  courseId: string;
  courseTitle: string;
  batchName: string;
  instructorName: string;
  mode: CohortMode;
  scheduleText: string;
  startDate: string;
  endDate: string;
  capacity: number;
  enrolledCount: number;
  status: CohortStatus;
  meetingLocation: string;
}

export const COURSE_IMAGE_MAP: Record<string, string> = {
  Perkantoran: '/src/assets/images/course_office_admin_1797953258815.jpg',
  Pemrograman: '/src/assets/images/course_web_dev_1797953258438.jpg',
  'Desain Grafis': '/src/assets/images/course_graphic_design_1797953260472.jpg',
  'Data & Analitik': '/src/assets/images/course_data_analytics_1797953260593.jpg',
  Jaringan: '/src/assets/images/course_web_dev_1797953258438.jpg',
};

export const INITIAL_SEED_COURSES: SeedCourse[] = [
  {
    id: 'crs-office-admin',
    code: 'OFF-101',
    title: 'Administrasi Perkantoran & Excel Lanjutan',
    category: 'Perkantoran',
    level: 'Pemula',
    durationWeeks: 6,
    sessionsCount: 12,
    feeIdr: 850000,
    description:
      'Pelatihan praktis penguasaan dokumen bisnis, pengolahan data dengan Microsoft Excel/Google Sheets, rumus lanjutan, PivotTable, serta pembuatan laporan operasional siap kerja.',
    syllabusSummary:
      'Tata naskah Word & surat massal · Fungsi Excel (XLOOKUP, SUMIFS, IF bertingkat) · PivotTable & Dashboard ringkas · Presentasi laporan bisnis.',
    imageUrl: '/src/assets/images/course_office_admin_1797953258815.jpg',
    isActive: true,
  },
  {
    id: 'crs-web-dev',
    code: 'WEB-201',
    title: 'Pengembangan Web Full-Stack Modern',
    category: 'Pemrograman',
    level: 'Menengah',
    durationWeeks: 10,
    sessionsCount: 20,
    feeIdr: 1850000,
    description:
      'Belajar merancang dan membangun aplikasi web responsif dari dasar HTML/CSS modern hingga JavaScript, React, serta integrasi REST API dan deployment cloud.',
    syllabusSummary:
      'Fundamental HTML5, CSS Grid & Tailwind · Logika JavaScript/TypeScript · Komponen & State React · Integrasi API, autentikasi, dan publikasi web.',
    imageUrl: '/src/assets/images/course_web_dev_1797953258438.jpg',
    isActive: true,
  },
  {
    id: 'crs-graphic-design',
    code: 'DSN-102',
    title: 'Desain Grafis & Komunikasi Visual Digital',
    category: 'Desain Grafis',
    level: 'Pemula',
    durationWeeks: 8,
    sessionsCount: 16,
    feeIdr: 1250000,
    description:
      'Program terarah untuk memahami hierarki visual, tipografi, komposisi warna, dan pembuatan aset branding serta konten media sosial profesional.',
    syllabusSummary:
      'Prinsip layout & tipografi · Identitas merek & sistem warna · Desain vektor & ilustrasi · Portofolio poster, kemasan, dan konten digital.',
    imageUrl: '/src/assets/images/course_graphic_design_1797953260472.jpg',
    isActive: true,
  },
  {
    id: 'crs-data-analytics',
    code: 'DAT-204',
    title: 'Analisis Data Bisnis & Visualisasi Dashboard',
    category: 'Data & Analitik',
    level: 'Menengah',
    durationWeeks: 8,
    sessionsCount: 16,
    feeIdr: 1650000,
    description:
      'Mengolah dataset operasional menjadi rekomendasi keputusan menggunakan SQL dasar, pembersihan data spreadsheet, statistik deskriptif, dan visualisasi interaktif.',
    syllabusSummary:
      'Pembersihan & validasi data · Query SQL (JOIN, GROUP BY, Agregasi) · KPI bisnis & analisis tren · Dashboard interaktif & storytelling data.',
    imageUrl: '/src/assets/images/course_data_analytics_1797953260593.jpg',
    isActive: true,
  },
];

export const INITIAL_SEED_COHORTS: SeedCohort[] = [
  {
    id: 'coh-off-b12',
    courseId: 'crs-office-admin',
    courseTitle: 'Administrasi Perkantoran & Excel Lanjutan',
    batchName: 'Gelombang 12 — Pagi',
    instructorName: 'Rendra Pratama, S.Kom',
    mode: 'Hybrid',
    scheduleText: 'Selasa & Kamis · 09.00 – 11.30 WIB',
    startDate: '2027-01-12',
    endDate: '2027-02-20',
    capacity: 20,
    enrolledCount: 8,
    status: 'dibuka',
    meetingLocation: 'Ruang Lab A2 / Zoom Live',
  },
  {
    id: 'coh-web-b08',
    courseId: 'crs-web-dev',
    courseTitle: 'Pengembangan Web Full-Stack Modern',
    batchName: 'Gelombang 08 — Malam',
    instructorName: 'Nadia Kusuma, M.T',
    mode: 'Online Live',
    scheduleText: 'Senin & Rabu · 19.00 – 21.30 WIB',
    startDate: '2027-01-18',
    endDate: '2027-03-26',
    capacity: 24,
    enrolledCount: 14,
    status: 'dibuka',
    meetingLocation: 'Zoom Live & GitHub Classroom',
  },
  {
    id: 'coh-dsn-b06',
    courseId: 'crs-graphic-design',
    courseTitle: 'Desain Grafis & Komunikasi Visual Digital',
    batchName: 'Gelombang 06 — Akhir Pekan',
    instructorName: 'Dimas Saputra, S.Ds',
    mode: 'Tatap Muka',
    scheduleText: 'Sabtu · 10.00 – 14.00 WIB',
    startDate: '2027-01-23',
    endDate: '2027-03-13',
    capacity: 16,
    enrolledCount: 11,
    status: 'dibuka',
    meetingLocation: 'Studio Kreatif Lantai 2',
  },
  {
    id: 'coh-dat-b05',
    courseId: 'crs-data-analytics',
    courseTitle: 'Analisis Data Bisnis & Visualisasi Dashboard',
    batchName: 'Gelombang 05 — Malam',
    instructorName: 'Siti Rahmawati, M.Stat',
    mode: 'Online Live',
    scheduleText: 'Selasa & Kamis · 19.30 – 21.30 WIB',
    startDate: '2027-01-26',
    endDate: '2027-03-23',
    capacity: 20,
    enrolledCount: 6,
    status: 'dibuka',
    meetingLocation: 'Google Meet & BigQuery Sandbox',
  },
];

export const DEFAULT_CONFIG = {
  institutionName: 'LokaKomputer',
  academicYear: '2027 · Periode Ganjil',
  bankName: 'Bank Mandiri',
  bankAccountNumber: '124-00-0987654-3',
  bankAccountHolder: 'LKP LokaKomputer Nusantara',
  contactWhatsapp: '0812-3456-7890',
  supportEmail: 'pendaftaran@lokakomputer.id',
  registrationOpen: true,
};
