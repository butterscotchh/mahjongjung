import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { OperationType, handleFirestoreError } from '../firestoreErrors.js';

export function subscribeRounds(sessionId, onData, onError) {
  const path = `sessions/${sessionId}/rounds`;
  const q = query(
    collection(db, 'sessions', sessionId, 'rounds'),
    orderBy('roundNumber', 'desc'),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function recordRound({
  session,
  type,
  winnerIndex,
  discarderIndex,
  fan,
  deltas,
}) {
  if (!session?.id || session.status !== 'active') {
    throw new Error('Sesi tidak aktif.');
  }
  if (!Array.isArray(deltas) || deltas.length !== 4) {
    throw new Error('Perubahan poin tidak valid.');
  }

  const sum = deltas[0] + deltas[1] + deltas[2] + deltas[3];
  if (sum !== 0) {
    throw new Error('Total perubahan poin harus seimbang (0).');
  }

  const nextRoundNumber = (session.roundCount || 0) + 1;
  const currentScores = Array.isArray(session.scores) && session.scores.length === 4
    ? session.scores
    : [0, 0, 0, 0];
  const nextScores = [
    Math.trunc(currentScores[0] + deltas[0]),
    Math.trunc(currentScores[1] + deltas[1]),
    Math.trunc(currentScores[2] + deltas[2]),
    Math.trunc(currentScores[3] + deltas[3]),
  ];

  const roundRef = doc(collection(db, 'sessions', session.id, 'rounds'));
  const now = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(roundRef, {
    roundNumber: nextRoundNumber,
    type,
    winnerIndex,
    discarderIndex,
    fan: Math.trunc(Number(fan) || 0),
    deltas: deltas.map((d) => Math.trunc(d)),
    createdAt: now,
  });

  batch.update(doc(db, 'sessions', session.id), {
    scores: nextScores,
    roundCount: nextRoundNumber,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return {
      roundId: roundRef.id,
      roundNumber: nextRoundNumber,
      scores: nextScores,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sessions/${session.id}/rounds`);
  }
}

export async function undoLastRound({ session, lastRound }) {
  if (!session?.id || !lastRound?.id) {
    throw new Error('Tidak ada ronde yang bisa dibatalkan.');
  }
  if (session.status !== 'active') {
    throw new Error('Sesi tidak aktif.');
  }

  const currentScores = Array.isArray(session.scores) && session.scores.length === 4
    ? session.scores
    : [0, 0, 0, 0];
  const roundDeltas = Array.isArray(lastRound.deltas) && lastRound.deltas.length === 4
    ? lastRound.deltas
    : [0, 0, 0, 0];

  const nextScores = [
    Math.trunc(currentScores[0] - roundDeltas[0]),
    Math.trunc(currentScores[1] - roundDeltas[1]),
    Math.trunc(currentScores[2] - roundDeltas[2]),
    Math.trunc(currentScores[3] - roundDeltas[3]),
  ];
  const nextRoundCount = Math.max(0, (session.roundCount || 0) - 1);

  const batch = writeBatch(db);
  batch.delete(doc(db, 'sessions', session.id, 'rounds', lastRound.id));
  batch.update(doc(db, 'sessions', session.id), {
    scores: nextScores,
    roundCount: nextRoundCount,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return { scores: nextScores, roundCount: nextRoundCount };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `sessions/${session.id}/rounds/${lastRound.id}`
    );
  }
}
