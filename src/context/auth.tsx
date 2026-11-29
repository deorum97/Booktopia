import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { auth, db, isFirebaseConfigured } from '@/lib/firebase';
import { claimNickname, cleanNickname, NICKNAME_PATTERN, registerInDirectory } from '@/lib/friends';
import { signInWithGoogleCredential } from '@/lib/google';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  configured: boolean;
  /** Nombre de la cuenta: el nickname elegido o, si aún no hay, lo que haya en el registro. */
  nickname: string;
  updateNickname: (nickname: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
}

function nicknameFor(user: User | null): string {
  return user?.displayName?.trim() || user?.email?.split('@')[0] || 'Lector';
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** El perfil es información secundaria: si falla, no bloquea el acceso. */
async function saveProfile(user: User, isNewAccount = false): Promise<void> {
  if (!db) return;

  const displayName = user.displayName?.trim() || user.email?.split('@')[0] || '';

  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        email: user.email ?? '',
        displayName: user.displayName ?? '',
        photoURL: user.photoURL ?? null,
        lastLoginAt: serverTimestamp(),
        ...(isNewAccount ? { createdAt: serverTimestamp() } : null),
      },
      { merge: true }
    );
  } catch {
    // Sin reglas publicadas o sin red: seguimos con la sesión iniciada.
  }

  if (user.email) {
    // Índice para que otros puedan encontrarte por email y mandarte solicitudes.
    await registerInDirectory({ uid: user.uid, displayName, email: user.email }).catch(
      () => undefined
    );
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setNickname(nicknameFor(nextUser));
      setLoading(false);
      // Al recuperar la sesión también nos aseguramos de estar en el índice de emails.
      if (nextUser) void saveProfile(nextUser);
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase no está configurado todavía.');
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    await saveProfile(credential.user);
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) throw new Error('Firebase no está configurado todavía.');
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const displayName = cleanNickname(name);
    if (displayName) {
      await updateProfile(credential.user, { displayName });
      await credential.user.reload().catch(() => undefined);
      // Reserva el nickname en el índice; si ya está cogido, se puede cambiar en Perfil.
      if (NICKNAME_PATTERN.test(displayName)) {
        await claimNickname(credential.user.uid, displayName).catch(() => undefined);
      }
    }
    await saveProfile(auth.currentUser ?? credential.user, true);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithGoogleCredential();
    if (auth?.currentUser) {
      await saveProfile(auth.currentUser);
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    if (!auth) throw new Error('Firebase no está configurado todavía.');
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
  }, []);

  const updateNickname = useCallback(async (value: string) => {
    if (!auth?.currentUser) throw new Error('Inicia sesión para cambiar tu nickname.');

    const clean = cleanNickname(value);
    if (!NICKNAME_PATTERN.test(clean)) {
      throw new Error(
        'El nickname debe tener entre 3 y 20 caracteres: letras, números, puntos, guiones o guiones bajos.'
      );
    }

    await claimNickname(auth.currentUser.uid, clean);
    await updateProfile(auth.currentUser, { displayName: clean });
    await auth.currentUser.reload().catch(() => undefined);
    await saveProfile(auth.currentUser);
    setNickname(clean);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      configured: isFirebaseConfigured,
      nickname,
      updateNickname,
      signIn,
      signUp,
      signOutUser,
      resetPassword,
      signInWithGoogle,
    }),
    [user, loading, nickname, updateNickname, signIn, signUp, signOutUser, resetPassword, signInWithGoogle]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}
