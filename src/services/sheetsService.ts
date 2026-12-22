import { DEFAULT_CONFIG, INITIAL_SEED_COHORTS, INITIAL_SEED_COURSES } from '../lib/seedData';
import { generateRegistrationCode } from '../lib/validation';
import type {
  AuditLog,
  Cohort,
  Course,
  PaymentMethod,
  PaymentStatus,
  Registration,
  RegistrationConfig,
  RegistrationStatus,
} from '../types';
import type {
  CohortInput,
  CourseInput,
  RegistrationCreateInput,
} from './firestoreService';

const STORAGE_KEY_URL = 'lokakomputer_gas_url';
const STORAGE_KEY_BACKEND = 'lokakomputer_db_backend';
const ENV_APPS_SCRIPT_URL = String(import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();

export const VERCEL_PROXY_PATH = '/api/sheets';

export type DatabaseBackend = 'firestore' | 'sheets';

export interface SheetsPingResult {
  ok: boolean;
  version?: string;
  spreadsheetName?: string;
  sheets?: string[];
  missingSheets?: string[];
  serverTime?: string;
  error?: string;
}

export function getEnvSheetsUrl(): string {
  return ENV_APPS_SCRIPT_URL;
}

export function getSavedSheetsUrl(): string {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY_URL) || '';
    return stored || ENV_APPS_SCRIPT_URL;
  } catch {
    return ENV_APPS_SCRIPT_URL;
  }
}

export function saveSheetsUrl(url: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_URL, url.trim());
  } catch {
    // ignore storage errors
  }
}

export function getSavedBackend(): DatabaseBackend {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY_BACKEND);
    if (val === 'sheets' && getSavedSheetsUrl()) return 'sheets';
    if (!val && ENV_APPS_SCRIPT_URL) return 'sheets';
    return 'firestore';
  } catch {
    return ENV_APPS_SCRIPT_URL ? 'sheets' : 'firestore';
  }
}

export function saveBackend(backend: DatabaseBackend): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_BACKEND, backend);
  } catch {
    // ignore storage errors
  }
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === VERCEL_PROXY_PATH) return true;
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_\-]+\/exec$/.test(
    trimmed
  );
}

async function gasGet<T>(
  baseUrl: string,
  params: Record<string, string>
): Promise<T> {
  const qs = new URLSearchParams(params).toString();
  const sep = baseUrl.includes('?') ? '&' : '?';
  const res = await fetch(`${baseUrl}${sep}${qs}`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat menghubungi endpoint Google Sheet.`);
  }
  const data = (await res.json()) as { ok?: boolean; error?: string } & T;
  if (data.ok === false) {
    throw new Error(data.error || 'Respons gagal dari Google Apps Script.');
  }
  return data;
}

async function gasPost<T>(
  baseUrl: string,
  payload: Record<string, unknown>
): Promise<T> {
  const isProxy = baseUrl.trim() === VERCEL_PROXY_PATH;
  // Gunakan text/plain untuk URL langsung Apps Script agar browser tidak mengirim preflight OPTIONS
  const res = await fetch(baseUrl, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': isProxy ? 'application/json' : 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengirim data ke endpoint Google Sheet.`);
  }
  const data = (await res.json()) as { ok?: boolean; error?: string } & T;
  if (data.ok === false) {
    throw new Error(data.error || 'Gagal memproses perintah di Google Apps Script.');
  }
  return data;
}

export async function pingSheetsBackend(url: string): Promise<SheetsPingResult> {
  if (!isValidAppsScriptUrl(url)) {
    throw new Error(
      'Format URL tidak valid. Pastikan berakhiran /exec dari deployment Web app Google Apps Script.'
    );
  }
  return gasGet<SheetsPingResult>(url.trim(), { action: 'ping' });
}

export async function sheetsFetchCatalog(url: string): Promise<{
  courses: Course[];
  cohorts: Cohort[];
  config: RegistrationConfig | null;
}> {
  const res = await gasGet<{
    courses: Course[];
    cohorts: Cohort[];
    config: RegistrationConfig | null;
  }>(url, { action: 'getCatalog' });
  return {
    courses: res.courses || [],
    cohorts: res.cohorts || [],
    config: res.config || null,
  };
}

export async function sheetsFetchRegistrations(
  url: string,
  actor: { uid: string; email: string; isAdmin: boolean }
): Promise<Registration[]> {
  const res = await gasGet<{ registrations: Registration[] }>(url, {
    action: 'getRegistrations',
    uid: actor.uid,
    email: actor.email,
    isAdmin: actor.isAdmin ? 'true' : 'false',
  });
  return res.registrations || [];
}

export async function sheetsFetchAuditLogs(
  url: string,
  email: string
): Promise<AuditLog[]> {
  const res = await gasGet<{ auditLogs: AuditLog[] }>(url, {
    action: 'getAuditLogs',
    email,
  });
  return res.auditLogs || [];
}

export async function sheetsSeedCatalog(
  url: string,
  actor: { uid: string; email: string }
): Promise<void> {
  await gasPost(url, {
    action: 'seedCatalog',
    actor,
    data: {
      courses: INITIAL_SEED_COURSES,
      cohorts: INITIAL_SEED_COHORTS,
      config: DEFAULT_CONFIG,
    },
  });
}

export async function sheetsSaveCourse(
  url: string,
  actor: { uid: string; email: string },
  input: CourseInput,
  id?: string
): Promise<void> {
  await gasPost(url, {
    action: 'saveCourse',
    actor,
    data: id ? { id, ...input } : input,
  });
}

export async function sheetsDeleteCourse(
  url: string,
  actor: { uid: string; email: string },
  id: string,
  title: string
): Promise<void> {
  await gasPost(url, { action: 'deleteCourse', actor, data: { id, title } });
}

export async function sheetsSaveCohort(
  url: string,
  actor: { uid: string; email: string },
  input: CohortInput,
  id?: string
): Promise<void> {
  await gasPost(url, {
    action: 'saveCohort',
    actor,
    data: id ? { id, ...input } : input,
  });
}

export async function sheetsDeleteCohort(
  url: string,
  actor: { uid: string; email: string },
  id: string,
  batchName: string
): Promise<void> {
  await gasPost(url, { action: 'deleteCohort', actor, data: { id, batchName } });
}

export async function sheetsCreateRegistration(
  url: string,
  actor: { uid: string; email: string },
  input: RegistrationCreateInput
): Promise<{ id: string; registrationCode: string }> {
  const registrationCode = generateRegistrationCode(input.course.code);
  const res = await gasPost<{ id: string; registrationCode: string }>(url, {
    action: 'createRegistration',
    actor,
    data: {
      registrationCode,
      courseId: input.course.id,
      courseTitle: input.course.title,
      cohortId: input.cohort.id,
      cohortName: input.cohort.batchName,
      feeIdr: Number(input.course.feeIdr),
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      educationLevel: input.educationLevel,
      occupation: (input.occupation || '').trim(),
      city: input.city.trim(),
      motivation: (input.motivation || '').trim(),
    },
  });
  return { id: res.id, registrationCode: res.registrationCode || registrationCode };
}

export async function sheetsSubmitPaymentProof(
  url: string,
  actor: { uid: string; email: string },
  registrationId: string,
  paymentMethod: Exclude<PaymentMethod, ''>,
  paymentRef: string,
  paymentNotes: string
): Promise<void> {
  await gasPost(url, {
    action: 'submitPaymentProof',
    actor,
    data: {
      id: registrationId,
      paymentMethod,
      paymentRef: paymentRef.trim(),
      paymentNotes: paymentNotes.trim(),
    },
  });
}

export async function sheetsCancelRegistration(
  url: string,
  actor: { uid: string; email: string },
  registrationId: string
): Promise<void> {
  await gasPost(url, {
    action: 'cancelRegistration',
    actor,
    data: { id: registrationId },
  });
}

export async function sheetsAdminUpdateRegistration(
  url: string,
  actor: { uid: string; email: string },
  reg: Registration,
  updates: {
    status: RegistrationStatus;
    paymentStatus: PaymentStatus;
    adminNotes: string;
    cohortId?: string;
    cohortName?: string;
  }
): Promise<void> {
  await gasPost(url, {
    action: 'adminUpdateRegistration',
    actor,
    data: {
      id: reg.id,
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      adminNotes: updates.adminNotes,
      cohortId: updates.cohortId,
      cohortName: updates.cohortName,
    },
  });
}

export async function sheetsDeleteRegistration(
  url: string,
  actor: { uid: string; email: string },
  reg: Registration
): Promise<void> {
  await gasPost(url, {
    action: 'deleteRegistration',
    actor,
    data: { id: reg.id, registrationCode: reg.registrationCode },
  });
}

export async function sheetsSaveConfig(
  url: string,
  actor: { uid: string; email: string },
  config: Omit<RegistrationConfig, 'updatedBy' | 'updatedAt'>
): Promise<void> {
  await gasPost(url, {
    action: 'saveConfig',
    actor,
    data: config,
  });
}
