import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { OperationType, handleFirestoreError } from '../firestoreErrors.js';
import constants from '../constants.json';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TABLE_NAME_MAX = constants.limits.tableNameMax;

function randomCode(length = 6) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return out;
}

export function subscribeTables(onData, onError) {
  const path = 'tables';
  const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(50));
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

export async function createTable(rawName) {
  const name = String(rawName || '').trim().slice(0, TABLE_NAME_MAX);
  if (!name) {
    throw new Error('Nama meja wajib diisi.');
  }

  const ref = doc(collection(db, 'tables'));
  const path = `tables/${ref.id}`;
  const now = serverTimestamp();

  try {
    await setDoc(ref, {
      name,
      status: 'idle',
      activeCode: '',
      activeSessionId: '',
      createdAt: now,
      updatedAt: now,
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameTable(tableId, rawName) {
  const name = String(rawName || '').trim().slice(0, TABLE_NAME_MAX);
  if (!name) {
    throw new Error('Nama meja wajib diisi.');
  }

  const path = `tables/${tableId}`;
  try {
    await updateDoc(doc(db, 'tables', tableId), {
      name,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTable(table) {
  if (!table?.id) return;
  if (table.status === 'active' || table.activeCode) {
    throw new Error('Tutup sesi aktif terlebih dahulu sebelum menghapus meja.');
  }

  const path = `tables/${table.id}`;
  try {
    await deleteDoc(doc(db, 'tables', table.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function generateUniqueCode() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = randomCode(6);
    const snap = await getDoc(doc(db, 'sessionCodes', candidate));
    if (!snap.exists()) {
      return candidate;
    }
  }
  throw new Error('Gagal membuat kode unik. Silakan coba lagi.');
}

export async function generateSessionForTable(table) {
  if (!table?.id) {
    throw new Error('Data meja tidak valid.');
  }
  if (table.status === 'active' && table.activeCode) {
    throw new Error('Meja ini sudah memiliki kode aktif.');
  }

  let code = '';
  try {
    code = await generateUniqueCode();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'sessionCodes');
  }

  const sessionRef = doc(collection(db, 'sessions'));
  const sessionId = sessionRef.id;
  const now = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(sessionRef, {
    tableId: table.id,
    tableName: table.name,
    code,
    ruleSet: '',
    status: 'waiting',
    playerIds: [],
    playerNames: [],
    scores: [0, 0, 0, 0],
    roundCount: 0,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'sessionCodes', code), {
    tableId: table.id,
    tableName: table.name,
    sessionId,
    status: 'waiting',
    createdAt: now,
    updatedAt: now,
  });

  batch.update(doc(db, 'tables', table.id), {
    status: 'active',
    activeCode: code,
    activeSessionId: sessionId,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return { code, sessionId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tables/${table.id}`);
  }
}

export async function closeSessionForTable(table) {
  if (!table?.id) return;

  const now = serverTimestamp();
  const batch = writeBatch(db);

  if (table.activeSessionId) {
    try {
      const sessSnap = await getDoc(doc(db, 'sessions', table.activeSessionId));
      if (sessSnap.exists()) {
        batch.update(doc(db, 'sessions', table.activeSessionId), {
          status: 'closed',
          closedAt: now,
          updatedAt: now,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `sessions/${table.activeSessionId}`);
    }
  }

  if (table.activeCode) {
    try {
      const codeSnap = await getDoc(doc(db, 'sessionCodes', table.activeCode));
      if (codeSnap.exists()) {
        batch.update(doc(db, 'sessionCodes', table.activeCode), {
          status: 'closed',
          updatedAt: now,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `sessionCodes/${table.activeCode}`);
    }
  }

  batch.update(doc(db, 'tables', table.id), {
    status: 'idle',
    activeCode: '',
    activeSessionId: '',
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tables/${table.id}`);
  }
}
