import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { OperationType, handleFirestoreError } from '../firestoreErrors.js';
import constants from '../constants.json';

const SESSION_XP = constants.xpRules.sessionCompletedXp;
const ROUND_XP = constants.xpRules.perRoundXp;

export async function fetchLeaderboard() {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('xp', '>=', 0),
      orderBy('xp', 'desc'),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function closeSessionAndAwardXp(sessionId) {
  if (!sessionId) {
    throw new Error('ID sesi tidak valid.');
  }

  let freshSession;
  try {
    const sessSnap = await getDoc(doc(db, 'sessions', sessionId));
    if (!sessSnap.exists()) {
      throw new Error('Sesi tidak ditemukan.');
    }
    freshSession = { id: sessSnap.id, ...sessSnap.data() };
  } catch (error) {
    if (error instanceof Error && error.message === 'Sesi tidak ditemukan.') {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `sessions/${sessionId}`);
  }

  if (freshSession.status === 'closed') {
    throw new Error('Sesi ini sudah ditutup sebelumnya.');
  }
  if (freshSession.status !== 'active') {
    throw new Error('Sesi belum dimulai.');
  }

  const roundCount = Math.max(0, Math.trunc(Number(freshSession.roundCount) || 0));
  const playerIds = Array.isArray(freshSession.playerIds) ? freshSession.playerIds : [];
  const xpEarned = SESSION_XP + roundCount * ROUND_XP;

  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.update(doc(db, 'sessions', freshSession.id), {
    status: 'closed',
    closedAt: now,
    updatedAt: now,
  });

  if (freshSession.code) {
    try {
      const codeSnap = await getDoc(doc(db, 'sessionCodes', freshSession.code));
      if (codeSnap.exists() && codeSnap.data().status === 'active') {
        batch.update(doc(db, 'sessionCodes', freshSession.code), {
          status: 'closed',
          updatedAt: now,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `sessionCodes/${freshSession.code}`);
    }
  }

  const updatedPlayers = [];
  for (const playerId of playerIds) {
    if (!playerId) continue;

    let publicSnap;
    try {
      publicSnap = await getDoc(doc(db, 'leaderboard', playerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `leaderboard/${playerId}`);
    }

    if (!publicSnap.exists()) {
      continue;
    }

    const current = publicSnap.data();
    const nextSessions = (Number(current.totalSessions) || 0) + 1;
    const nextRounds = (Number(current.totalRounds) || 0) + roundCount;
    const nextXp = nextSessions * SESSION_XP + nextRounds * ROUND_XP;

    batch.update(doc(db, 'players', playerId), {
      totalSessions: nextSessions,
      totalRounds: nextRounds,
      xp: nextXp,
      updatedAt: now,
    });

    batch.update(doc(db, 'leaderboard', playerId), {
      totalSessions: nextSessions,
      totalRounds: nextRounds,
      xp: nextXp,
      updatedAt: now,
    });

    updatedPlayers.push({
      id: playerId,
      displayName: current.displayName,
      xp: nextXp,
    });
  }

  try {
    await batch.commit();
    return {
      sessionId: freshSession.id,
      roundCount,
      xpEarned,
      updatedPlayers,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sessions/${freshSession.id}`);
  }
}
