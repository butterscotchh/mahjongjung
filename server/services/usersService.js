import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { OperationType, handleFirestoreError } from '../firestoreErrors.js';

export async function fetchPlayersForAdmin() {
  const path = 'players';
  try {
    const q = query(collection(db, path), orderBy('xp', 'desc'), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deletePlayerByAdmin(playerId) {
  if (!playerId) return;

  const batch = writeBatch(db);
  batch.delete(doc(db, 'players', playerId));
  batch.delete(doc(db, 'leaderboard', playerId));

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `players/${playerId}`);
  }
}
