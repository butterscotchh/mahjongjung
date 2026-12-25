import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../../../server/firebase.js';
import { OperationType, handleFirestoreError } from '../../../server/firestoreErrors.js';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/constants.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthError('');

      if (!currentUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const isBootstrapped =
        currentUser.emailVerified === true &&
        currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

      if (isBootstrapped) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminPath = `admins/${currentUser.uid}`;
        const snap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdmin(snap.exists());
        if (!snap.exists()) {
          setAuthError('Akun ini tidak terdaftar sebagai admin.');
        }
        void adminPath;
      } catch (error) {
        setIsAdmin(false);
        try {
          handleFirestoreError(error, OperationType.GET, `admins/${currentUser.uid}`);
        } catch {
          setAuthError('Gagal memverifikasi akses admin.');
        }
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  async function loginWithGoogle() {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Login gagal.');
    }
  }

  async function logout() {
    setAuthError('');
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Logout gagal.');
    }
  }

  const value = {
    user,
    isAdmin,
    authReady,
    authError,
    loginWithGoogle,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }
  return ctx;
}
