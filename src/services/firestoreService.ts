import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_CONFIG,
  INITIAL_SEED_COHORTS,
  INITIAL_SEED_COURSES,
} from '../lib/seedData';
import { BLUEPRINT_LIMITS, generateRegistrationCode } from '../lib/validation';
import type {
  AuditLog,
  AuditTargetType,
  Cohort,
  CohortMode,
  CohortStatus,
  Course,
  CourseCategory,
  CourseLevel,
  EducationLevel,
  PaymentMethod,
  PaymentStatus,
  Registration,
  RegistrationConfig,
  RegistrationStatus,
  RoleMember,
  StaffInvite,
  UserProfile,
  UserRole,
} from '../types';

export interface CourseInput {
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
}

export interface CohortInput {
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

export interface RegistrationCreateInput {
  course: Course;
  cohort: Cohort;
  fullName: string;
  email: string;
  phone: string;
  educationLevel: EducationLevel;
  occupation?: string;
  city: string;
  motivation?: string;
}

export async function fetchCourses(): Promise<Course[]> {
  try {
    const q = query(collection(db, 'courses'), orderBy('code'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courses');
  }
}

export async function fetchCohorts(): Promise<Cohort[]> {
  try {
    const q = query(collection(db, 'cohorts'), orderBy('startDate'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Cohort, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'cohorts');
  }
}

export async function fetchRegistrationConfig(): Promise<RegistrationConfig | null> {
  const path = 'registrationConfig/default';
  try {
    const snap = await getDoc(doc(db, 'registrationConfig', 'default'));
    if (!snap.exists()) return null;
    return snap.data() as RegistrationConfig;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchRegistrations(
  role: UserRole,
  uid: string
): Promise<Registration[]> {
  try {
    const q =
      role === 'super_admin' || role === 'operator'
        ? query(collection(db, 'registrations'), orderBy('createdAt', 'desc'), limit(100))
        : role === 'instruktur'
          ? query(
              collection(db, 'registrations'),
              where('status', '==', 'terverifikasi'),
              orderBy('createdAt', 'desc'),
              limit(100)
            )
          : query(
              collection(db, 'registrations'),
              where('applicantUid', '==', uid),
              orderBy('createdAt', 'desc'),
              limit(50)
            );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Registration, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'registrations');
  }
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AuditLog, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'auditLogs');
  }
}

async function writeAuditLog(
  action: string,
  targetType: AuditTargetType,
  targetId: string,
  summary: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) return;
  try {
    await addDoc(collection(db, 'auditLogs'), {
      actorUid: currentUser.uid,
      actorEmail: currentUser.email.slice(0, BLUEPRINT_LIMITS.emailMax),
      action: action.slice(0, 64),
      targetType,
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, BLUEPRINT_LIMITS.auditSummaryMax),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'auditLogs');
  }
}

export async function seedInitialCatalog(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Silakan masuk sebagai admin terlebih dahulu.');
  try {
    const coursesBatch = writeBatch(db);

    for (const course of INITIAL_SEED_COURSES) {
      const ref = doc(db, 'courses', course.id);
      coursesBatch.set(ref, {
        code: course.code,
        title: course.title,
        category: course.category,
        level: course.level,
        durationWeeks: course.durationWeeks,
        sessionsCount: course.sessionsCount,
        feeIdr: course.feeIdr,
        description: course.description,
        syllabusSummary: course.syllabusSummary,
        imageUrl: course.imageUrl,
        isActive: course.isActive,
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const configRef = doc(db, 'registrationConfig', 'default');
    coursesBatch.set(configRef, {
      ...DEFAULT_CONFIG,
      updatedBy: currentUser.uid,
      updatedAt: serverTimestamp(),
    });

    await coursesBatch.commit();

    const cohortsBatch = writeBatch(db);
    for (const cohort of INITIAL_SEED_COHORTS) {
      const ref = doc(db, 'cohorts', cohort.id);
      cohortsBatch.set(ref, {
        courseId: cohort.courseId,
        courseTitle: cohort.courseTitle,
        batchName: cohort.batchName,
        instructorName: cohort.instructorName,
        mode: cohort.mode,
        scheduleText: cohort.scheduleText,
        startDate: cohort.startDate,
        endDate: cohort.endDate,
        capacity: cohort.capacity,
        enrolledCount: cohort.enrolledCount,
        status: cohort.status,
        meetingLocation: cohort.meetingLocation,
        createdBy: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await cohortsBatch.commit();

    await writeAuditLog(
      'SEED_CATALOG',
      'config',
      'default',
      'Menginisialisasi 4 program kursus, 4 gelombang jadwal, dan konfigurasi pembayaran.'
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'courses');
  }
}

export async function createCourse(input: CourseInput): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Anda belum masuk.');
  try {
    const docRef = await addDoc(collection(db, 'courses'), {
      code: input.code.trim().toUpperCase().slice(0, BLUEPRINT_LIMITS.codeMax),
      title: input.title.trim().slice(0, BLUEPRINT_LIMITS.titleMax),
      category: input.category,
      level: input.level,
      durationWeeks: Math.max(1, Math.min(104, Number(input.durationWeeks))),
      sessionsCount: Math.max(1, Math.min(300, Number(input.sessionsCount))),
      feeIdr: Math.max(0, Math.min(100000000, Number(input.feeIdr))),
      description: input.description.trim().slice(0, BLUEPRINT_LIMITS.descriptionMax),
      syllabusSummary: input.syllabusSummary.trim().slice(0, BLUEPRINT_LIMITS.syllabusMax),
      imageUrl: (input.imageUrl || '').slice(0, BLUEPRINT_LIMITS.imageUrlMax),
      isActive: input.isActive,
      createdBy: currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      'CREATE_COURSE',
      'course',
      docRef.id,
      `Menambahkan program kursus "${input.title.trim()}" (${input.code.trim().toUpperCase()}).`
    );
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'courses');
  }
}

export async function updateCourse(id: string, input: CourseInput): Promise<void> {
  try {
    await updateDoc(doc(db, 'courses', id), {
      code: input.code.trim().toUpperCase().slice(0, BLUEPRINT_LIMITS.codeMax),
      title: input.title.trim().slice(0, BLUEPRINT_LIMITS.titleMax),
      category: input.category,
      level: input.level,
      durationWeeks: Math.max(1, Math.min(104, Number(input.durationWeeks))),
      sessionsCount: Math.max(1, Math.min(300, Number(input.sessionsCount))),
      feeIdr: Math.max(0, Math.min(100000000, Number(input.feeIdr))),
      description: input.description.trim().slice(0, BLUEPRINT_LIMITS.descriptionMax),
      syllabusSummary: input.syllabusSummary.trim().slice(0, BLUEPRINT_LIMITS.syllabusMax),
      imageUrl: (input.imageUrl || '').slice(0, BLUEPRINT_LIMITS.imageUrlMax),
      isActive: input.isActive,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      'UPDATE_COURSE',
      'course',
      id,
      `Memperbarui program kursus "${input.title.trim()}".`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `courses/${id}`);
  }
}

export async function deleteCourse(id: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'courses', id));
    await writeAuditLog('DELETE_COURSE', 'course', id, `Menghapus program kursus "${title}".`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `courses/${id}`);
  }
}

export async function createCohort(input: CohortInput): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Anda belum masuk.');
  try {
    const cap = Math.max(1, Math.min(500, Number(input.capacity)));
    const docRef = await addDoc(collection(db, 'cohorts'), {
      courseId: input.courseId,
      courseTitle: input.courseTitle.trim().slice(0, BLUEPRINT_LIMITS.titleMax),
      batchName: input.batchName.trim().slice(0, BLUEPRINT_LIMITS.batchNameMax),
      instructorName: input.instructorName.trim().slice(0, BLUEPRINT_LIMITS.instructorMax),
      mode: input.mode,
      scheduleText: input.scheduleText.trim().slice(0, BLUEPRINT_LIMITS.scheduleMax),
      startDate: input.startDate,
      endDate: input.endDate,
      capacity: cap,
      enrolledCount: Math.max(0, Math.min(cap, Number(input.enrolledCount))),
      status: input.status,
      meetingLocation: input.meetingLocation.trim().slice(0, BLUEPRINT_LIMITS.locationMax),
      createdBy: currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      'CREATE_COHORT',
      'cohort',
      docRef.id,
      `Membuka gelombang "${input.batchName.trim()}" untuk ${input.courseTitle}.`
    );
    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'cohorts');
  }
}

export async function updateCohort(id: string, input: CohortInput): Promise<void> {
  try {
    const cap = Math.max(1, Math.min(500, Number(input.capacity)));
    await updateDoc(doc(db, 'cohorts', id), {
      courseId: input.courseId,
      courseTitle: input.courseTitle.trim().slice(0, BLUEPRINT_LIMITS.titleMax),
      batchName: input.batchName.trim().slice(0, BLUEPRINT_LIMITS.batchNameMax),
      instructorName: input.instructorName.trim().slice(0, BLUEPRINT_LIMITS.instructorMax),
      mode: input.mode,
      scheduleText: input.scheduleText.trim().slice(0, BLUEPRINT_LIMITS.scheduleMax),
      startDate: input.startDate,
      endDate: input.endDate,
      capacity: cap,
      enrolledCount: Math.max(0, Math.min(cap, Number(input.enrolledCount))),
      status: input.status,
      meetingLocation: input.meetingLocation.trim().slice(0, BLUEPRINT_LIMITS.locationMax),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      'UPDATE_COHORT',
      'cohort',
      id,
      `Memperbarui jadwal "${input.batchName.trim()}" (${input.courseTitle}).`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `cohorts/${id}`);
  }
}

export async function deleteCohort(id: string, batchName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'cohorts', id));
    await writeAuditLog('DELETE_COHORT', 'cohort', id, `Menghapus gelombang "${batchName}".`);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cohorts/${id}`);
  }
}

export async function submitRegistration(
  input: RegistrationCreateInput
): Promise<{ id: string; registrationCode: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Silakan masuk dengan akun Google sebelum mendaftar.');

  const registrationCode = generateRegistrationCode(input.course.code);
  try {
    const docRef = await addDoc(collection(db, 'registrations'), {
      registrationCode,
      applicantUid: currentUser.uid,
      courseId: input.course.id,
      courseTitle: input.course.title.slice(0, BLUEPRINT_LIMITS.titleMax),
      cohortId: input.cohort.id,
      cohortName: input.cohort.batchName.slice(0, BLUEPRINT_LIMITS.batchNameMax),
      feeIdr: Number(input.course.feeIdr),
      fullName: input.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMax),
      email: input.email.trim().slice(0, BLUEPRINT_LIMITS.emailMax),
      phone: input.phone.trim().slice(0, BLUEPRINT_LIMITS.phoneMax),
      educationLevel: input.educationLevel,
      occupation: (input.occupation || '').trim().slice(0, BLUEPRINT_LIMITS.occupationMax),
      city: input.city.trim().slice(0, BLUEPRINT_LIMITS.cityMax),
      motivation: (input.motivation || '').trim().slice(0, BLUEPRINT_LIMITS.motivationMax),
      status: 'menunggu_pembayaran',
      paymentStatus: 'belum_bayar',
      paymentMethod: '',
      paymentRef: '',
      paymentNotes: '',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, registrationCode };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'registrations');
  }
}

export async function submitPaymentProof(
  registrationId: string,
  paymentMethod: Exclude<PaymentMethod, ''>,
  paymentRef: string,
  paymentNotes: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'registrations', registrationId), {
      paymentMethod,
      paymentRef: paymentRef.trim().slice(0, BLUEPRINT_LIMITS.paymentRefMax),
      paymentNotes: paymentNotes.trim().slice(0, BLUEPRINT_LIMITS.paymentNotesMax),
      paymentStatus: 'menunggu_verifikasi',
      status: 'menunggu_verifikasi',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `registrations/${registrationId}`);
  }
}

export async function cancelRegistration(registrationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'registrations', registrationId), {
      status: 'dibatalkan',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `registrations/${registrationId}`);
  }
}

export async function adminUpdateRegistration(
  reg: Registration,
  updates: {
    status: RegistrationStatus;
    paymentStatus: PaymentStatus;
    adminNotes: string;
    cohortId?: string;
    cohortName?: string;
  }
): Promise<void> {
  try {
    const payload: Record<string, unknown> = {
      status: updates.status,
      paymentStatus: updates.paymentStatus,
      adminNotes: updates.adminNotes.trim().slice(0, BLUEPRINT_LIMITS.adminNotesMax),
      updatedAt: serverTimestamp(),
    };
    if (updates.cohortId && updates.cohortName) {
      payload.cohortId = updates.cohortId;
      payload.cohortName = updates.cohortName.slice(0, BLUEPRINT_LIMITS.batchNameMax);
    }
    await updateDoc(doc(db, 'registrations', reg.id), payload);
    await writeAuditLog(
      'UPDATE_REGISTRATION',
      'registration',
      reg.id,
      `${reg.registrationCode} (${reg.fullName}) diubah ke status "${updates.status}" / pembayaran "${updates.paymentStatus}".`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `registrations/${reg.id}`);
  }
}

export async function adminDeleteRegistration(reg: Registration): Promise<void> {
  try {
    await deleteDoc(doc(db, 'registrations', reg.id));
    await writeAuditLog(
      'DELETE_REGISTRATION',
      'registration',
      reg.id,
      `Menghapus data pendaftaran ${reg.registrationCode} (${reg.fullName}).`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `registrations/${reg.id}`);
  }
}

export async function saveRegistrationConfig(
  config: Omit<RegistrationConfig, 'updatedBy' | 'updatedAt'>
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Anda belum masuk.');
  try {
    await setDoc(doc(db, 'registrationConfig', 'default'), {
      institutionName: config.institutionName.trim().slice(0, 120),
      academicYear: config.academicYear.trim().slice(0, 40),
      bankName: config.bankName.trim().slice(0, 60),
      bankAccountNumber: config.bankAccountNumber.trim().slice(0, 40),
      bankAccountHolder: config.bankAccountHolder.trim().slice(0, 120),
      contactWhatsapp: config.contactWhatsapp.trim().slice(0, 24),
      supportEmail: config.supportEmail.trim().slice(0, 160),
      registrationOpen: Boolean(config.registrationOpen),
      updatedBy: currentUser.uid,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      'UPDATE_CONFIG',
      'config',
      'default',
      'Memperbarui pengaturan periode pendaftaran dan rekening pembayaran resmi.'
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'registrationConfig/default');
  }
}

export async function fetchUserProfiles(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), orderBy('lastLoginAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function fetchRoleMembers(): Promise<RoleMember[]> {
  try {
    const q = query(collection(db, 'roleMembers'), orderBy('updatedAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RoleMember, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'roleMembers');
  }
}

export async function saveRoleMember(input: {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  notes?: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Anda belum masuk.');
  try {
    await setDoc(doc(db, 'roleMembers', input.uid), {
      uid: input.uid,
      email: input.email.trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.emailMax),
      displayName: input.displayName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMax),
      role: input.role,
      isActive: input.isActive,
      notes: (input.notes || '').trim().slice(0, 200),
      updatedBy: currentUser.uid,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      'UPDATE_USER_ROLE',
      'user',
      input.uid,
      `Menetapkan peran "${input.role}" (${input.isActive ? 'aktif' : 'nonaktif'}) untuk ${input.email}.`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `roleMembers/${input.uid}`);
  }
}

export async function removeRoleMember(uid: string, email: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'roleMembers', uid));
    await writeAuditLog(
      'REMOVE_USER_ROLE',
      'user',
      uid,
      `Mencabut peran khusus untuk ${email} (kembali ke peran Peserta).`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `roleMembers/${uid}`);
  }
}

export async function fetchStaffInvites(): Promise<StaffInvite[]> {
  try {
    const q = query(collection(db, 'staffInvites'), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StaffInvite, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'staffInvites');
  }
}

export async function createStaffInvite(input: {
  email: string;
  displayName: string;
  role: UserRole;
  notes?: string;
}): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Anda belum masuk.');
  try {
    const docRef = await addDoc(collection(db, 'staffInvites'), {
      email: input.email.trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.emailMax),
      displayName: input.displayName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMax),
      role: input.role,
      notes: (input.notes || '').trim().slice(0, 200),
      createdBy: currentUser.uid,
      createdAt: serverTimestamp(),
    });
    await writeAuditLog(
      'CREATE_STAFF_INVITE',
      'user',
      docRef.id,
      `Mengundang ${input.email.trim().toLowerCase()} dengan peran "${input.role}".`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'staffInvites');
  }
}

export async function deleteStaffInvite(id: string, email: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staffInvites', id));
    await writeAuditLog(
      'DELETE_STAFF_INVITE',
      'user',
      id,
      `Menghapus undangan peran untuk ${email}.`
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staffInvites/${id}`);
  }
}
