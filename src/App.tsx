import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  GitBranch,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  Table2,
  UserCog,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginModal } from './components/LoginModal';
import { LoginView } from './components/LoginView';
import { OverviewView } from './components/OverviewView';
import { PaymentMethodsView } from './components/PaymentMethodsView';
import { ProgramsView } from './components/ProgramsView';
import { RegisterView } from './components/RegisterView';
import { RegistrationsView } from './components/RegistrationsView';
import {
  applyFavicon,
  getSavedInstitutionName,
  getSavedSchoolLogo,
  resetSchoolLogo,
  saveInstitutionName,
  saveSchoolLogo,
  SchoolLogo,
} from './components/SchoolLogo';
import { SettingsView } from './components/SettingsView';
import { SheetsIntegrationView } from './components/SheetsIntegrationView';
import { StructureView } from './components/StructureView';
import { UsersView } from './components/UsersView';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { parseFriendlyError } from './lib/firebase';
import {
  loadPaymentChannels,
  resetPaymentChannels,
  savePaymentChannels,
  type PaymentChannel,
} from './lib/paymentMethods';
import {
  getSavedBackend,
  getSavedSheetsUrl,
  saveBackend,
  saveSheetsUrl,
  sheetsAdminUpdateRegistration,
  sheetsCancelRegistration,
  sheetsCreateRegistration,
  sheetsDeleteCohort,
  sheetsDeleteCourse,
  sheetsDeleteRegistration,
  sheetsFetchAuditLogs,
  sheetsFetchCatalog,
  sheetsFetchRegistrations,
  sheetsSaveCohort,
  sheetsSaveConfig,
  sheetsSaveCourse,
  sheetsSeedCatalog,
  sheetsSubmitPaymentProof,
  type DatabaseBackend,
} from './services/sheetsService';
import {
  adminDeleteRegistration,
  adminUpdateRegistration,
  cancelRegistration,
  createCohort,
  createCourse,
  createStaffInvite,
  deleteCohort,
  deleteCourse,
  deleteStaffInvite,
  fetchAuditLogs,
  fetchCohorts,
  fetchCourses,
  fetchRegistrationConfig,
  fetchRegistrations,
  fetchRoleMembers,
  fetchStaffInvites,
  fetchUserProfiles,
  removeRoleMember,
  saveRegistrationConfig,
  saveRoleMember,
  seedInitialCatalog,
  submitPaymentProof,
  submitRegistration,
  updateCohort,
  updateCourse,
  type CohortInput,
  type CourseInput,
  type RegistrationCreateInput,
} from './services/firestoreService';
import {
  USER_ROLE_LABELS,
  type AppView,
  type AuditLog,
  type Cohort,
  type Course,
  type PaymentMethod,
  type PaymentStatus,
  type Registration,
  type RegistrationConfig,
  type RegistrationStatus,
  type RoleMember,
  type StaffInvite,
  type UserProfile,
  type UserRole,
} from './types';

const VIEW_LABELS: Record<AppView, string> = {
  overview: 'Ringkasan',
  structure: 'Struktur & Alur',
  programs: 'Program & Jadwal',
  register: 'Pendaftaran Baru',
  registrations: 'Data Pendaftar',
  payments: 'Metode Pembayaran',
  login: 'Login Multi-User',
  users: 'Kelola Pengguna',
  settings: 'Pengaturan Lembaga',
  sheets: 'Sheet & Apps Script',
};

function Workspace() {
  const {
    user,
    authReady,
    role,
    isSuperAdmin,
    isOperatorOrAbove,
    isInstructorOrAbove,
    pendingInvite,
    accountInactive,
    authError,
    authErrorCode,
    signingIn,
    signInWithGoogle,
    logOut,
    clearAuthError,
    refreshRole,
  } = useAuth();

  const [activeView, setActiveView] = useState<AppView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const [dbBackend, setDbBackend] = useState<DatabaseBackend>(() => getSavedBackend());
  const [sheetsUrl, setSheetsUrl] = useState<string>(() => getSavedSheetsUrl());
  const [schoolLogo, setSchoolLogo] = useState<string>(() => getSavedSchoolLogo());
  const [institutionNameCache, setInstitutionNameCache] = useState<string>(() =>
    getSavedInstitutionName()
  );
  const [paymentChannels, setPaymentChannels] = useState<PaymentChannel[]>(() =>
    loadPaymentChannels(null, getSavedInstitutionName())
  );

  const [courses, setCourses] = useState<Course[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [config, setConfig] = useState<RegistrationConfig | null>(null);

  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [roleMembers, setRoleMembers] = useState<RoleMember[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingPrivate, setLoadingPrivate] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [preselectedCourseId, setPreselectedCourseId] = useState('');
  const [preselectedCohortId, setPreselectedCohortId] = useState('');

  const actorInfo = {
    uid: user?.uid || 'guest',
    email: user?.email || '',
  };

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      if (dbBackend === 'sheets' && sheetsUrl) {
        const res = await sheetsFetchCatalog(sheetsUrl);
        setCourses(res.courses);
        setCohorts(res.cohorts);
        setConfig(res.config);
      } else {
        const [cList, chList, cfg] = await Promise.all([
          fetchCourses(),
          fetchCohorts(),
          fetchRegistrationConfig(),
        ]);
        setCourses(cList);
        setCohorts(chList);
        setConfig(cfg);
      }
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    } finally {
      setLoadingPublic(false);
    }
  }, [dbBackend, sheetsUrl]);

  const loadPrivateData = useCallback(async () => {
    if (!authReady || !user) {
      setRegistrations([]);
      setAuditLogs([]);
      return;
    }
    setLoadingPrivate(true);
    try {
      if (dbBackend === 'sheets' && sheetsUrl) {
        const regList = await sheetsFetchRegistrations(sheetsUrl, {
          uid: user.uid,
          email: user.email || '',
          isAdmin: isOperatorOrAbove,
        });
        setRegistrations(regList);
        if (isSuperAdmin && user.email) {
          const logs = await sheetsFetchAuditLogs(sheetsUrl, user.email);
          setAuditLogs(logs);
        } else {
          setAuditLogs([]);
        }
      } else {
        const regList = await fetchRegistrations(role, user.uid);
        setRegistrations(regList);
        if (isOperatorOrAbove) {
          const logs = await fetchAuditLogs();
          setAuditLogs(logs);
        } else {
          setAuditLogs([]);
        }
      }
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    } finally {
      setLoadingPrivate(false);
    }
  }, [authReady, user, role, isSuperAdmin, isOperatorOrAbove, dbBackend, sheetsUrl]);

  const loadUsersData = useCallback(async () => {
    if (!authReady || !user || !isSuperAdmin || dbBackend !== 'firestore') {
      setUsersList([]);
      setRoleMembers([]);
      setStaffInvites([]);
      return;
    }
    setLoadingUsers(true);
    try {
      const [profiles, roles, invites] = await Promise.all([
        fetchUserProfiles(),
        fetchRoleMembers(),
        fetchStaffInvites(),
      ]);
      setUsersList(profiles);
      setRoleMembers(roles);
      setStaffInvites(invites);
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    } finally {
      setLoadingUsers(false);
    }
  }, [authReady, user, isSuperAdmin, dbBackend]);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    void loadPrivateData();
  }, [loadPrivateData]);

  useEffect(() => {
    void loadUsersData();
  }, [loadUsersData]);

  useEffect(() => {
    if ((activeView === 'users' || activeView === 'settings') && !isSuperAdmin) {
      setActiveView('overview');
    } else if (activeView === 'sheets' && !isOperatorOrAbove) {
      setActiveView('overview');
    }
  }, [activeView, isSuperAdmin, isOperatorOrAbove]);

  const effectiveInstitutionName =
    config?.institutionName || institutionNameCache || 'LokaKomputer';

  useEffect(() => {
    if (config?.institutionName) {
      setInstitutionNameCache(config.institutionName);
      saveInstitutionName(config.institutionName);
    }
  }, [config?.institutionName]);

  useEffect(() => {
    document.title = `${effectiveInstitutionName} — Manajemen Pendaftaran Kursus Komputer`;
  }, [effectiveInstitutionName]);

  useEffect(() => {
    applyFavicon(schoolLogo);
  }, [schoolLogo]);

  useEffect(() => {
    setPaymentChannels(loadPaymentChannels(config, effectiveInstitutionName));
  }, [config, effectiveInstitutionName]);

  const navigate = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    setGlobalError(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSelectRegisterCohort = (courseId: string, cohortId: string) => {
    setPreselectedCourseId(courseId);
    setPreselectedCohortId(cohortId);
    navigate('register');
  };

  const handleActivateSheets = async (url: string) => {
    saveSheetsUrl(url);
    saveBackend('sheets');
    setSheetsUrl(url);
    setDbBackend('sheets');
    setGlobalError(null);
    showNotice('Database beralih ke Google Sheet & Google Apps Script.');
  };

  const handleSwitchToFirestore = () => {
    saveBackend('firestore');
    setDbBackend('firestore');
    setGlobalError(null);
    showNotice('Database beralih kembali ke Firebase Firestore.');
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setGlobalError(null);
    try {
      if (dbBackend === 'sheets' && sheetsUrl) {
        await sheetsSeedCatalog(sheetsUrl, actorInfo);
      } else {
        await seedInitialCatalog();
      }
      await Promise.all([loadPublicData(), loadPrivateData()]);
      showNotice('Data awal program kursus dan gelombang berhasil dimuat.');
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateCourse = async (input: CourseInput) => {
    if (dbBackend === 'sheets' && sheetsUrl) {
      await sheetsSaveCourse(sheetsUrl, actorInfo, input);
    } else {
      await createCourse(input);
    }
    await Promise.all([loadPublicData(), loadPrivateData()]);
    showNotice('Program kursus baru berhasil ditambahkan.');
  };

  const handleUpdateCourse = async (id: string, input: CourseInput) => {
    if (dbBackend === 'sheets' && sheetsUrl) {
      await sheetsSaveCourse(sheetsUrl, actorInfo, input, id);
    } else {
      await updateCourse(id, input);
    }
    await Promise.all([loadPublicData(), loadPrivateData()]);
    showNotice('Perubahan program kursus berhasil disimpan.');
  };

  const handleDeleteCourse = async (id: string, title: string) => {
    try {
      if (dbBackend === 'sheets' && sheetsUrl) {
        await sheetsDeleteCourse(sheetsUrl, actorInfo, id, title);
      } else {
        await deleteCourse(id, title);
      }
      await Promise.all([loadPublicData(), loadPrivateData()]);
      showNotice('Program kursus berhasil dihapus.');
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    }
  };

  const handleCreateCohort = async (input: CohortInput) => {
    if (dbBackend === 'sheets' && sheetsUrl) {
      await sheetsSaveCohort(sheetsUrl, actorInfo, input);
    } else {
      await createCohort(input);
    }
    await Promise.all([loadPublicData(), loadPrivateData()]);
    showNotice('Gelombang jadwal baru berhasil dibuat.');
  };

  const handleUpdateCohort = async (id: string, input: CohortInput) => {
    if (dbBackend === 'sheets' && sheetsUrl) {
      await sheetsSaveCohort(sheetsUrl, actorInfo, input, id);
    } else {
      await updateCohort(id, input);
    }
    await Promise.all([loadPublicData(), loadPrivateData()]);
    showNotice('Perubahan gelombang jadwal berhasil disimpan.');
  };

  const handleDeleteCohort = async (id: string, batchName: string) => {
    try {
      if (dbBackend === 'sheets' && sheetsUrl) {
        await sheetsDeleteCohort(sheetsUrl, actorInfo, id, batchName);
      } else {
        await deleteCohort(id, batchName);
      }
      await Promise.all([loadPublicData(), loadPrivateData()]);
      showNotice('Gelombang jadwal berhasil dihapus.');
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    }
  };

  const handleSubmitRegistration = async (input: RegistrationCreateInput) => {
    const result =
      dbBackend === 'sheets' && sheetsUrl
        ? await sheetsCreateRegistration(sheetsUrl, actorInfo, input)
        : await submitRegistration(input);
    await loadPrivateData();
    showNotice(`Pendaftaran ${result.registrationCode} berhasil dikirim.`);
    return result;
  };

  const handleSubmitPaymentProof = async (
    registrationId: string,
    method: Exclude<PaymentMethod, ''>,
    ref: string,
    notes: string
  ) => {
    if (dbBackend === 'sheets' && sheetsUrl) {
      await sheetsSubmitPaymentProof(sheetsUrl, actorInfo, registrationId, method, ref, notes);
    } else {
      await submitPaymentProof(registrationId, method, ref, notes);
    }
    await loadPrivateData();
    showNotice('Referensi pembayaran berhasil dikirim untuk diverifikasi admin.');
  };

  const handleCancelRegistration = async (registrationId: string) => {
    try {
      if (dbBackend === 'sheets' && sheetsUrl) {
        await sheetsCancelRegistration(sheetsUrl, actorInfo, registrationId);
      } else {
        await cancelRegistration(registrationId);
      }
      await loadPrivateData();
      showNotice('Pendaftaran berhasil dibatalkan.');
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    }
  };

  const handleAdminUpdateRegistration = async (
    reg: Registration,
    updates: {
      status: RegistrationStatus;
      paymentStatus: PaymentStatus;
      adminNotes: string;
      cohortId?: string;
      cohortName?: string;
    }
  ) => {
    if (dbBackend === 'sheets' && sheetsUrl) {
      await sheetsAdminUpdateRegistration(sheetsUrl, actorInfo, reg, updates);
    } else {
      await adminUpdateRegistration(reg, updates);
    }
    await loadPrivateData();
    showNotice(`Status pendaftaran ${reg.registrationCode} berhasil diperbarui.`);
  };

  const handleAdminDeleteRegistration = async (reg: Registration) => {
    try {
      if (dbBackend === 'sheets' && sheetsUrl) {
        await sheetsDeleteRegistration(sheetsUrl, actorInfo, reg);
      } else {
        await adminDeleteRegistration(reg);
      }
      await loadPrivateData();
      showNotice(`Data pendaftaran ${reg.registrationCode} telah dihapus.`);
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    }
  };

  const handleSaveConfig = async (
    cfg: Omit<RegistrationConfig, 'updatedBy' | 'updatedAt'>
  ) => {
    saveInstitutionName(cfg.institutionName);
    setInstitutionNameCache(cfg.institutionName.trim());
    if (dbBackend === 'sheets' && sheetsUrl) {
      await sheetsSaveConfig(sheetsUrl, actorInfo, cfg);
    } else {
      await saveRegistrationConfig(cfg);
    }
    await Promise.all([loadPublicData(), loadPrivateData()]);
    showNotice('Identitas lembaga dan pengaturan pendaftaran berhasil diperbarui.');
  };

  const handleSaveRole = async (input: {
    uid: string;
    email: string;
    displayName: string;
    role: UserRole;
    isActive: boolean;
    notes?: string;
  }) => {
    await saveRoleMember(input);
    await Promise.all([loadUsersData(), loadPrivateData(), refreshRole()]);
    showNotice(
      `Peran ${input.displayName} diperbarui ke ${USER_ROLE_LABELS[input.role].label}.`
    );
  };

  const handleRemoveRole = async (uid: string, email: string) => {
    try {
      await removeRoleMember(uid, email);
      await Promise.all([loadUsersData(), loadPrivateData()]);
      showNotice(`Peran khusus ${email} dicabut dan dikembalikan ke Peserta.`);
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    }
  };

  const handleCreateInvite = async (input: {
    email: string;
    displayName: string;
    role: UserRole;
    notes?: string;
  }) => {
    await createStaffInvite(input);
    await Promise.all([loadUsersData(), loadPrivateData()]);
    showNotice(`Undangan peran untuk ${input.email} berhasil disimpan.`);
  };

  const handleDeleteInvite = async (id: string, email: string) => {
    try {
      await deleteStaffInvite(id, email);
      await Promise.all([loadUsersData(), loadPrivateData()]);
      showNotice(`Undangan untuk ${email} telah dihapus.`);
    } catch (err) {
      setGlobalError(parseFriendlyError(err));
    }
  };

  const handleSwitchAccount = async () => {
    clearAuthError();
    setGlobalError(null);
    const ok = await signInWithGoogle();
    if (ok) {
      setLoginModalOpen(false);
    }
  };

  const registrationsNavLabel = isOperatorOrAbove
    ? 'Data Pendaftar'
    : isInstructorOrAbove
      ? 'Peserta Kelas'
      : 'Pendaftaran Saya';

  const navItems: { key: AppView; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { key: 'structure', label: 'Struktur & Alur', icon: GitBranch },
    { key: 'programs', label: 'Program & Jadwal', icon: BookOpen },
    { key: 'register', label: 'Pendaftaran Baru', icon: UserPlus },
    {
      key: 'registrations',
      label: registrationsNavLabel,
      icon: ClipboardList,
    },
    { key: 'payments', label: 'Metode Pembayaran', icon: Wallet },
    { key: 'login', label: 'Login Multi-User', icon: LogIn },
    ...(isSuperAdmin
      ? [
          { key: 'users' as AppView, label: 'Kelola Pengguna', icon: UserCog },
          { key: 'settings' as AppView, label: 'Pengaturan Lembaga', icon: Settings },
        ]
      : []),
    ...(isOperatorOrAbove
      ? [{ key: 'sheets' as AppView, label: 'Sheet & Apps Script', icon: Table2 }]
      : []),
  ];

  const displayError = authError || globalError;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 flex items-center border-b border-slate-100">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SchoolLogo
              src={schoolLogo}
              alt={`Logo ${effectiveInstitutionName}`}
              className="w-8 h-8"
            />
            <span className="truncate">{effectiveInstitutionName}</span>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          {user ? (
            <div className="space-y-2.5">
              <div className="px-2">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {user.displayName || user.email}
                </div>
                <div className={`text-[11px] font-medium mt-0.5 ${USER_ROLE_LABELS[role].badgeClass}`}>
                  {USER_ROLE_LABELS[role].label}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="flex items-center justify-center gap-1.5 px-2 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Ganti Akun
                </button>
                <button
                  type="button"
                  onClick={() => void logOut()}
                  className="flex items-center justify-center gap-1.5 px-2 py-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3 h-3" />
                  Keluar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('login')}
              disabled={signingIn}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {signingIn ? 'Menghubungkan…' : 'Masuk Multi-User'}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
              <span className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
                <SchoolLogo
                  src={schoolLogo}
                  alt={`Logo ${effectiveInstitutionName}`}
                  className="w-7 h-7"
                />
                <span className="truncate">{effectiveInstitutionName}</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigate(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-100">
              {user ? (
                <div className="space-y-2.5">
                  <div className="px-1">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {user.displayName || user.email}
                    </div>
                    <div className={`text-[11px] font-medium ${USER_ROLE_LABELS[role].badgeClass}`}>
                      {USER_ROLE_LABELS[role].label}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('login')}
                      className="flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Ganti Akun
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        void logOut();
                      }}
                      className="flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" />
                      Keluar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Masuk Multi-User
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 sm:h-16 bg-white border-b border-slate-200 sticky top-0 z-20 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline shrink-0">
                {effectiveInstitutionName}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {activeView === 'registrations'
                  ? registrationsNavLabel
                  : VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeView !== 'login' && (
              <button
                type="button"
                onClick={() => navigate('login')}
                className="hidden sm:flex px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {user ? USER_ROLE_LABELS[role].label : 'Login Multi-User'}
              </button>
            )}
            {activeView !== 'register' && (
              <button
                type="button"
                onClick={() => navigate('register')}
                className="px-3 sm:px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Daftar Kursus
              </button>
            )}
          </div>
        </header>

        {/* Feedback Banners */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6">
          {displayError && (
            <div
              role="alert"
              className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-4"
            >
              <span>{displayError}</span>
              <button
                type="button"
                onClick={() => {
                  setGlobalError(null);
                  clearAuthError();
                }}
                className="text-rose-700 hover:bg-rose-100 p-1 rounded cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {notice && (
            <div
              role="status"
              className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-4"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-emerald-700 hover:bg-emerald-100 p-1 rounded cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {user && accountInactive && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-sm">
              Akun staff Anda sedang dinonaktifkan oleh Super Admin. Sementara ini akses Anda dibatasi sebagai Peserta.
            </div>
          )}

          {user && !accountInactive && pendingInvite && role === 'peserta' && (
            <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-4 py-3 text-sm">
              Email Anda terdaftar sebagai undangan peran{' '}
              <strong>{USER_ROLE_LABELS[pendingInvite.role].label}</strong>. Silakan hubungi Super Admin untuk aktivasi peran di menu <strong>Kelola Pengguna</strong>.
            </div>
          )}

          {activeView === 'overview' && (
            <OverviewView
              courses={courses}
              cohorts={cohorts}
              registrations={registrations}
              config={config}
              schoolLogo={schoolLogo}
              isAdmin={isOperatorOrAbove}
              isSignedIn={Boolean(user)}
              loading={loadingPublic || loadingPrivate}
              onNavigate={navigate}
              onSelectRegisterCohort={handleSelectRegisterCohort}
              onSeedCatalog={handleSeedCatalog}
              seeding={seeding}
            />
          )}

          {activeView === 'structure' && <StructureView />}

          {activeView === 'programs' && (
            <ProgramsView
              courses={courses}
              cohorts={cohorts}
              isAdmin={isSuperAdmin}
              loading={loadingPublic}
              onSelectRegisterCohort={handleSelectRegisterCohort}
              onCreateCourse={handleCreateCourse}
              onUpdateCourse={handleUpdateCourse}
              onDeleteCourse={handleDeleteCourse}
              onCreateCohort={handleCreateCohort}
              onUpdateCohort={handleUpdateCohort}
              onDeleteCohort={handleDeleteCohort}
              onSeedCatalog={handleSeedCatalog}
              seeding={seeding}
            />
          )}

          {activeView === 'register' && (
            <RegisterView
              courses={courses}
              cohorts={cohorts}
              config={config}
              schoolLogo={schoolLogo}
              paymentChannels={paymentChannels}
              preselectedCourseId={preselectedCourseId}
              preselectedCohortId={preselectedCohortId}
              isSignedIn={Boolean(user)}
              userDisplayName={user?.displayName || ''}
              userEmail={user?.email || ''}
              signingIn={signingIn}
              onSignIn={async () => setLoginModalOpen(true)}
              onSubmitRegistration={handleSubmitRegistration}
              onNavigate={navigate}
            />
          )}

          {activeView === 'registrations' && (
            <RegistrationsView
              registrations={registrations}
              courses={courses}
              cohorts={cohorts}
              auditLogs={auditLogs}
              config={config}
              schoolLogo={schoolLogo}
              paymentChannels={paymentChannels}
              onUpdateSchoolLogo={(dataUrl) => {
                saveSchoolLogo(dataUrl);
                setSchoolLogo(dataUrl);
                showNotice('Logo sekolah berhasil diperbarui.');
              }}
              onResetSchoolLogo={() => {
                resetSchoolLogo();
                setSchoolLogo(getSavedSchoolLogo());
                showNotice('Logo sekolah dikembalikan ke default.');
              }}
              isAdmin={isSuperAdmin}
              canVerify={isOperatorOrAbove}
              canManageSettings={isSuperAdmin}
              canViewAudit={isOperatorOrAbove}
              isInstructorView={role === 'instruktur'}
              isSignedIn={Boolean(user)}
              loading={loadingPrivate}
              signingIn={signingIn}
              onSignIn={async () => setLoginModalOpen(true)}
              onSubmitPaymentProof={handleSubmitPaymentProof}
              onCancelRegistration={handleCancelRegistration}
              onAdminUpdate={handleAdminUpdateRegistration}
              onAdminDelete={handleAdminDeleteRegistration}
              onSaveConfig={handleSaveConfig}
            />
          )}

          {activeView === 'payments' && (
            <PaymentMethodsView
              institutionName={effectiveInstitutionName}
              channels={paymentChannels}
              isSuperAdmin={isSuperAdmin}
              onSaveChannels={(next) => {
                savePaymentChannels(next);
                setPaymentChannels(next);
                showNotice('Daftar metode pembayaran berhasil diperbarui.');
              }}
              onResetChannels={() => {
                const next = resetPaymentChannels(config, effectiveInstitutionName);
                setPaymentChannels(next);
                showNotice('Metode pembayaran dikembalikan ke pengaturan awal.');
              }}
              onNavigate={navigate}
            />
          )}

          {activeView === 'login' && (
            <LoginView
              institutionName={effectiveInstitutionName}
              schoolLogo={schoolLogo}
              isSignedIn={Boolean(user)}
              userDisplayName={user?.displayName || ''}
              userEmail={user?.email || ''}
              role={role}
              isSuperAdmin={isSuperAdmin}
              isOperatorOrAbove={isOperatorOrAbove}
              isInstructorOrAbove={isInstructorOrAbove}
              pendingInvite={pendingInvite}
              accountInactive={accountInactive}
              signingIn={signingIn}
              error={authError}
              errorCode={authErrorCode}
              onSignIn={handleSwitchAccount}
              onLogOut={logOut}
              onNavigate={navigate}
            />
          )}

          {activeView === 'settings' && isSuperAdmin && (
            <SettingsView
              config={config}
              schoolLogo={schoolLogo}
              institutionNameFallback={effectiveInstitutionName}
              onUpdateSchoolLogo={(dataUrl) => {
                saveSchoolLogo(dataUrl);
                setSchoolLogo(dataUrl);
                showNotice('Logo lembaga kursus berhasil diperbarui.');
              }}
              onResetSchoolLogo={() => {
                resetSchoolLogo();
                setSchoolLogo(getSavedSchoolLogo());
                showNotice('Logo lembaga kursus dikembalikan ke default.');
              }}
              onSaveConfig={handleSaveConfig}
            />
          )}

          {activeView === 'users' && isSuperAdmin && (
            dbBackend === 'firestore' ? (
              <UsersView
                users={usersList}
                roleMembers={roleMembers}
                staffInvites={staffInvites}
                loading={loadingUsers}
                onSaveRole={handleSaveRole}
                onRemoveRole={handleRemoveRole}
                onCreateInvite={handleCreateInvite}
                onDeleteInvite={handleDeleteInvite}
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <h2 className="text-lg font-semibold text-slate-900">
                  Manajemen Peran Multi-User Menggunakan Firebase Firestore
                </h2>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                  Saat ini aplikasi sedang menggunakan backend <strong>Google Sheet &amp; Apps Script</strong>. Beralihlah ke Firebase Firestore dari menu <strong>Sheet &amp; Apps Script</strong> untuk mengelola peran pengguna (Super Admin, Operator, Instruktur, Peserta).
                </p>
                <button
                  type="button"
                  onClick={() => navigate('sheets')}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Buka Pengaturan Database
                </button>
              </div>
            )
          )}

          {activeView === 'sheets' && isOperatorOrAbove && (
            <SheetsIntegrationView
              dbBackend={dbBackend}
              sheetsUrl={sheetsUrl}
              onActivateSheets={handleActivateSheets}
              onSwitchToFirestore={handleSwitchToFirestore}
              onSeedSheets={handleSeedCatalog}
              seeding={seeding}
            />
          )}
        </main>

        <LoginModal
          open={loginModalOpen}
          institutionName={effectiveInstitutionName}
          schoolLogo={schoolLogo}
          signingIn={signingIn}
          error={authError}
          errorCode={authErrorCode}
          onClose={() => setLoginModalOpen(false)}
          onSignIn={handleSwitchAccount}
        />

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 pt-4 pb-24 lg:pb-4 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <SchoolLogo
              src={schoolLogo}
              alt={`Logo ${effectiveInstitutionName}`}
              className="w-5 h-5"
            />
            © 2027 {effectiveInstitutionName}. Sistem Manajemen Pendaftaran Kursus Komputer.
          </span>
          {config && (
            <span>
              Layanan: {config.contactWhatsapp} · {config.supportEmail}
            </span>
          )}
        </footer>
      </div>

      {/* Android / Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama seluler"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {(
            [
              { key: 'overview', label: 'Beranda', icon: LayoutDashboard },
              { key: 'programs', label: 'Program', icon: BookOpen },
              { key: 'register', label: 'Daftar', icon: UserPlus },
              {
                key: 'registrations',
                label: isOperatorOrAbove ? 'Data' : isInstructorOrAbove ? 'Kelas' : 'Status',
                icon: ClipboardList,
              },
              { key: 'login', label: 'Akun', icon: LogIn },
            ] as { key: AppView; label: string; icon: typeof LayoutDashboard }[]
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.key)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'text-blue-700'
                    : 'text-slate-500 active:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`}
                  aria-hidden="true"
                />
                <span className="truncate max-w-full px-1">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Workspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
