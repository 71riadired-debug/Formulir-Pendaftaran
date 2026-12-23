import type { Timestamp } from 'firebase/firestore';

export type CourseCategory =
  | 'Perkantoran'
  | 'Pemrograman'
  | 'Desain Grafis'
  | 'Data & Analitik'
  | 'Jaringan';

export type CourseLevel = 'Pemula' | 'Menengah' | 'Lanjutan';

export type CohortMode = 'Online Live' | 'Tatap Muka' | 'Hybrid';

export type CohortStatus = 'dibuka' | 'penuh' | 'berlangsung' | 'selesai' | 'ditutup';

export type RegistrationStatus =
  | 'menunggu_pembayaran'
  | 'menunggu_verifikasi'
  | 'terverifikasi'
  | 'daftar_tunggu'
  | 'ditolak'
  | 'dibatalkan';

export type PaymentStatus =
  | 'belum_bayar'
  | 'menunggu_verifikasi'
  | 'lunas'
  | 'ditolak';

export type PaymentMethod = '' | 'Transfer Bank' | 'Virtual Account' | 'QRIS';

export type EducationLevel =
  | 'SMP/Sederajat'
  | 'SMA/SMK'
  | 'D3'
  | 'S1'
  | 'S2/Lainnya';

export type AuditTargetType = 'course' | 'cohort' | 'registration' | 'config' | 'user';

export interface Course {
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
  imageUrl?: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Cohort {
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
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Registration {
  id: string;
  registrationCode: string;
  applicantUid: string;
  courseId: string;
  courseTitle: string;
  cohortId: string;
  cohortName: string;
  feeIdr: number;
  fullName: string;
  email: string;
  phone: string;
  educationLevel: EducationLevel;
  occupation?: string;
  city: string;
  motivation?: string;
  status: RegistrationStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentRef?: string;
  paymentNotes?: string;
  adminNotes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: AuditTargetType;
  targetId: string;
  summary: string;
  createdAt?: Timestamp | null;
}

export interface RegistrationConfig {
  institutionName: string;
  academicYear: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  contactWhatsapp: string;
  supportEmail: string;
  registrationOpen: boolean;
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export type UserRole = 'super_admin' | 'operator' | 'instruktur' | 'peserta';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  createdAt?: Timestamp | null;
  lastLoginAt?: Timestamp | null;
}

export interface RoleMember {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  notes?: string;
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export interface StaffInvite {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  notes?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
}

export const USER_ROLE_LABELS: Record<UserRole, { label: string; description: string; badgeClass: string }> = {
  super_admin: {
    label: 'Super Admin',
    description: 'Akses penuh: kelola kursus, gelombang, verifikasi pendaftar, pengaturan, dan manajemen peran pengguna.',
    badgeClass: 'text-blue-700',
  },
  operator: {
    label: 'Operator Pendaftaran',
    description: 'Kelola gelombang jadwal, verifikasi pembayaran pendaftar, ekspor laporan CSV/Excel, dan log aktivitas.',
    badgeClass: 'text-emerald-700',
  },
  instruktur: {
    label: 'Instruktur',
    description: 'Melihat katalog program, jadwal kelas yang berjalan, serta daftar peserta yang telah terverifikasi lunas.',
    badgeClass: 'text-amber-700',
  },
  peserta: {
    label: 'Peserta',
    description: 'Mendaftar kursus online, mengirim referensi pembayaran, dan memantau status pendaftaran milik sendiri.',
    badgeClass: 'text-slate-600',
  },
};

export type AppView =
  | 'overview'
  | 'structure'
  | 'programs'
  | 'register'
  | 'registrations'
  | 'payments'
  | 'login'
  | 'users'
  | 'settings'
  | 'sheets';

export const ADMIN_EMAIL = '71riadi.red@gmail.com';
