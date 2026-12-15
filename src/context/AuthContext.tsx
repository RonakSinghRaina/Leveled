import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, OWNER_EMAIL } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isOwner: boolean;
  authError: string | null;
  authNotice: string | null;
  signingIn: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthMessages: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        const email = (firebaseUser.email || '').trim().toLowerCase();
        if (!firebaseUser.emailVerified) {
          setAuthNotice(
            'Your Google account email must be verified before adding or editing entries.'
          );
        } else if (OWNER_EMAIL && email !== OWNER_EMAIL) {
          setAuthNotice(
            'Signed in as a read-only visitor. Only the configured collection owner can add, edit, or delete entries.'
          );
        } else {
          setAuthNotice(null);
        }
      } else {
        setAuthNotice(null);
      }
    });
    return unsubscribe;
  }, []);

  const isOwner = Boolean(
    user &&
      user.emailVerified &&
      (!OWNER_EMAIL || (user.email || '').trim().toLowerCase() === OWNER_EMAIL)
  );

  const signInWithGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = (result.user.email || '').trim().toLowerCase();
      if (!result.user.emailVerified) {
        setAuthError('Your Google account email must be verified before editing is allowed.');
      } else if (OWNER_EMAIL && email !== OWNER_EMAIL) {
        setAuthNotice(
          `Signed in as ${result.user.email}. This account does not match the configured owner email, so the archive remains read-only.`
        );
      }
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code: string }).code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not yet authorised in Firebase Authentication. Add this domain under Authentication → Settings → Authorised domains.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    setAuthNotice(null);
    await signOut(auth);
  };

  const clearAuthMessages = () => {
    setAuthError(null);
    setAuthNotice(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isOwner,
        authError,
        authNotice,
        signingIn,
        signInWithGoogle,
        signOutUser,
        clearAuthMessages,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
