import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { OperationType, handleFirestoreError } from '../firestoreErrors.js';
import constants from '../constants.json';

const CODE_MIN = constants.limits.sessionCodeMin;
const CODE_MAX = constants.limits.sessionCodeMax;
const NAME_MAX = constants.limits.playerNameMax;

export async function lookupSessionCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (code.length < CODE_MIN || code.length > CODE_MAX || !/^[A-Z0-9]+$/.test(code)) {
    throw new Error('Format kode tidak valid (4–12 huruf/angka).');
  }

  const path = `sessionCodes/${code}`;
  try {
    const snap = await getDoc(doc(db, 'sessionCodes', code));
    if (!snap.exists()) {
      return null;
    }
    return { code: snap.id, ...snap.data() };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchSession(sessionId) {
  if (!sessionId || !/^[a-zA-Z0-9_-]{1,128}$/.test(sessionId)) {
    return null;
  }

  const path = `sessions/${sessionId}`;
  try {
    const snap = await getDoc(doc(db, 'sessions', sessionId));
    if (!snap.exists()) {
      return null;
    }
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function lookupPublicPlayerByKey(playerKey) {
  if (!playerKey || !/^[a-zA-Z0-9_-]{1,128}$/.test(playerKey)) {
    return null;
  }

  const path = `leaderboard/${playerKey}`;
  try {
    const snap = await getDoc(doc(db, 'leaderboard', playerKey));
    if (!snap.exists()) {
      return null;
    }
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function startSessionWithPlayers({ session, ruleSet, players }) {
  if (!session?.id || !session?.code) {
    throw new Error('Data sesi tidak valid.');
  }
  if (ruleSet !== 'HK' && ruleSet !== 'MCR') {
    throw new Error('Pilih aturan permainan (HK atau MCR).');
  }
  if (!Array.isArray(players) || players.length !== 4) {
    throw new Error('Wajib mengisi tepat 4 pemain.');
  }

  const now = serverTimestamp();
  const batch = writeBatch(db);
  const playerIds = [];
  const playerNames = [];

  for (const player of players) {
    const cleanName = String(player.displayName || '').trim().slice(0, NAME_MAX);
    const existingPublic = await lookupPublicPlayerByKey(player.playerKey);

    playerIds.push(player.playerKey);
    playerNames.push(cleanName);

    const privateRef = doc(db, 'players', player.playerKey);
    const publicRef = doc(db, 'leaderboard', player.playerKey);

    if (!existingPublic) {
      batch.set(privateRef, {
        displayName: cleanName,
        contactType: player.contactType,
        contactValue: player.contactValue,
        maskedContact: player.maskedContact,
        xp: 0,
        totalSessions: 0,
        totalRounds: 0,
        createdAt: now,
        updatedAt: now,
      });

      batch.set(publicRef, {
        displayName: cleanName,
        contactType: player.contactType,
        maskedContact: player.maskedContact,
        xp: 0,
        totalSessions: 0,
        totalRounds: 0,
        createdAt: now,
        updatedAt: now,
      });
    } else if (existingPublic.displayName !== cleanName) {
      batch.update(privateRef, {
        displayName: cleanName,
        updatedAt: now,
      });

      batch.update(publicRef, {
        displayName: cleanName,
        updatedAt: now,
      });
    }
  }

  batch.update(doc(db, 'sessions', session.id), {
    ruleSet,
    status: 'active',
    playerIds,
    playerNames,
    scores: [0, 0, 0, 0],
    roundCount: 0,
    updatedAt: now,
  });

  batch.update(doc(db, 'sessionCodes', session.code), {
    status: 'active',
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sessions/${session.id}`);
  }
}
