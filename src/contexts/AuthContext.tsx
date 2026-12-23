import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  parseFriendlyError,
} from '../lib/firebase';
import { ADMIN_EMAIL, type StaffInvite, type UserRole } from '../types';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  role: UserRole;
  isSuperAdmin: boolean;
  isOperatorOrAbove: boolean;
  isInstructorOrAbove: boolean;
  isAdmin: boolean;
  pendingInvite: StaffInvite | null;
  accountInactive: boolean;
  authError: string | null;
  authErrorCode: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<boolean>;
  logOut: () => Promise<void>;
  clearAuthError: () => void;
  refreshRole: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function resolveUserRole(nextUser: User): Promise<{
  role: UserRole;
  inactive: boolean;
  invite: StaffInvite | null;
}> {
  const emailVerified = nextUser.emailVerified === true;
  if (!emailVerified) {
    return { role: 'peserta', inactive: false, invite: null };
  }

  // Bootstrap Super Admin email (case-insensitive)
  if ((nextUser.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return { role: 'super_admin', inactive: false, invite: null };
  }

  // Check explicit /admins/{uid}
  try {
    const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
    if (adminDoc.exists()) {
      return { role: 'super_admin', inactive: false, invite: null };
    }
  } catch {
    // ignore
  }

  // Check /roleMembers/{uid}
  try {
    const roleDoc = await getDoc(doc(db, 'roleMembers', nextUser.uid));
    if (roleDoc.exists()) {
      const data = roleDoc.data() as { role?: UserRole; isActive?: boolean };
      if (data.isActive === false) {
        return { role: 'peserta', inactive: true, invite: null };
      }
      if (
        data.role === 'super_admin' ||
        data.role === 'operator' ||
        data.role === 'instruktur' ||
        data.role === 'peserta'
      ) {
        return { role: data.role, inactive: false, invite: null };
      }
    }
  } catch {
    // ignore
  }

  // Check pending staff invite for this verified email
  let invite: StaffInvite | null = null;
  if (nextUser.email) {
    try {
      const invQ = query(
        collection(db, 'staffInvites'),
        where('email', '==', nextUser.email.toLowerCase()),
        limit(1)
      );
      const invSnap = await getDocs(invQ);
      if (!invSnap.empty) {
        const d = invSnap.docs[0];
        invite = { id: d.id, ...(d.data() as Omit<StaffInvite, 'id'>) };
      }
    } catch {
      // ignore
    }
  }

  return { role: 'peserta', inactive: false, invite };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<UserRole>('peserta');
  const [accountInactive, setAccountInactive] = useState(false);
  const [pendingInvite, setPendingInvite] = useState<StaffInvite | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const syncRole = async (targetUser: User | null) => {
    if (!targetUser) {
      setRole('peserta');
      setAccountInactive(false);
      setPendingInvite(null);
      return;
    }
    const result = await resolveUserRole(targetUser);
    setRole(result.role);
    setAccountInactive(result.inactive);
    setPendingInvite(result.invite);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setRole('peserta');
        setAccountInactive(false);
        setPendingInvite(null);
        setAuthReady(true);
        return;
      }

      await syncRole(nextUser);
      setAuthReady(true);

      // Sync private user profile once per auth session (verified users only)
      if (nextUser.emailVerified === true && nextUser.email) {
        try {
          const profileRef = doc(db, 'users', nextUser.uid);
          const existingSnap = await getDoc(profileRef);
          const displayName = (
            nextUser.displayName ||
            nextUser.email.split('@')[0] ||
            'Peserta'
          ).slice(0, 120);
          const email = nextUser.email.toLowerCase().slice(0, 160);
          const photoURL = (nextUser.photoURL || '').slice(0, 500);
          if (!existingSnap.exists()) {
            await setDoc(profileRef, {
              uid: nextUser.uid,
              displayName,
              email,
              photoURL,
              createdAt: serverTimestamp(),
              lastLoginAt: serverTimestamp(),
            });
          } else {
            await updateDoc(profileRef, {
              displayName,
              email,
              photoURL,
              lastLoginAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Gagal sinkronisasi profil pengguna:', err);
          setAuthError(parseFriendlyError(err));
        }
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = async (): Promise<boolean> => {
    setAuthError(null);
    setAuthErrorCode(null);
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncRole(cred.user);
      return true;
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err && typeof err.code === 'string'
          ? err.code
          : null;
      setAuthErrorCode(code);
      setAuthError(parseFriendlyError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  };

  const logOut = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    await signOut(auth);
  };

  const refreshRole = async () => {
    await syncRole(user);
  };

  const isSuperAdmin = role === 'super_admin';
  const isOperatorOrAbove = role === 'super_admin' || role === 'operator';
  const isInstructorOrAbove =
    role === 'super_admin' || role === 'operator' || role === 'instruktur';

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        role,
        isSuperAdmin,
        isOperatorOrAbove,
        isInstructorOrAbove,
        isAdmin: isSuperAdmin,
        pendingInvite,
        accountInactive,
        authError,
        authErrorCode,
        signingIn,
        signInWithGoogle,
        logOut,
        clearAuthError: () => {
          setAuthError(null);
          setAuthErrorCode(null);
        },
        refreshRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
