import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  signOut,
  updatePassword,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db, getSecondaryAuth } from '../firebase.js';
import { OperationType, handleFirestoreError } from '../firestoreErrors.js';

export async function fetchAdmins() {
  const path = 'admins';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function changeAdminPassword(currentPassword, newPassword) {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Sesi admin tidak ditemukan. Silakan login ulang.');
  }
  if (!currentPassword) {
    throw new Error('Password lama wajib diisi.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Password baru minimal 6 karakter.');
  }

  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
}

export async function createAdminAccount({ email, password, displayName }) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(displayName || '').trim().slice(0, 60);

  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Format email tidak valid.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password minimal 6 karakter.');
  }

  const secondaryAuth = getSecondaryAuth();
  let newUid;

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, normalizedEmail, password);
    newUid = cred.user.uid;
  } finally {
    await signOut(secondaryAuth).catch(() => {});
  }

  const payload = {
    email: normalizedEmail,
    createdAt: serverTimestamp(),
  };
  if (cleanName) {
    payload.displayName = cleanName;
  }

  try {
    await setDoc(doc(db, 'admins', newUid), payload);
    return { id: newUid, email: normalizedEmail, displayName: cleanName };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${newUid}`);
  }
}

export async function removeAdminRecord(adminUid) {
  if (!adminUid) return;
  if (auth.currentUser?.uid === adminUid) {
    throw new Error('Tidak dapat menghapus akun admin yang sedang login.');
  }
  try {
    await deleteDoc(doc(db, 'admins', adminUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${adminUid}`);
  }
}
