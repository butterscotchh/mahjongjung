import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../../server/firebase.js';
import { OperationType, handleFirestoreError } from '../../../server/firestoreErrors.js';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/constants.js';

const AuthContext = createContext(null);

function formatAuthError(error) {
  const code = error?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Login Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password).';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Email atau password salah.';
  }
  if (code === 'auth/invalid-email') {
    return 'Format email tidak valid.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Terlalu banyak percobaan login. Coba beberapa saat lagi.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Email ini sudah terdaftar.';
  }
  if (code === 'auth/weak-password') {
    return 'Password terlalu lemah (minimal 6 karakter).';
  }
  return error instanceof Error ? error.message : 'Terjadi kesalahan autentikasi.';
}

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

      const isBootstrappedVerified =
        currentUser.emailVerified === true &&
        currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL;

      if (isBootstrappedVerified) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const snap = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdmin(snap.exists());
        if (!snap.exists()) {
          if (currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL && !currentUser.emailVerified) {
            setAuthError('Email admin utama belum diverifikasi. Verifikasi email atau tambahkan UID ke koleksi admins.');
          } else {
            setAuthError('Akun ini tidak terdaftar sebagai admin.');
          }
        }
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

  async function loginWithEmail(email, password) {
    setAuthError('');
    try {
      await signInWithEmailAndPassword(auth, String(email || '').trim(), password);
    } catch (error) {
      setAuthError(formatAuthError(error));
    }
  }

  async function sendVerification() {
    if (!auth.currentUser) return false;
    try {
      await sendEmailVerification(auth.currentUser);
      return true;
    } catch (error) {
      setAuthError(formatAuthError(error));
      return false;
    }
  }

  async function logout() {
    setAuthError('');
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(formatAuthError(error));
    }
  }

  const value = {
    user,
    isAdmin,
    authReady,
    authError,
    loginWithEmail,
    sendVerification,
    logout,
    formatAuthError,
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
