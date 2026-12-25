import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchSession } from '../../../server/services/sessionsService.js';
import SessionSetup from '../components/session/SessionSetup.jsx';

export default function SessionPage() {
  const { sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadSession = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchSession(sessionId);
      setSession(data);
    } catch {
      setErrorMsg('Gagal memuat data sesi.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  if (loading) {
    return (
      <section className="space-y-2">
        <p className="text-sm text-gray-600">Memuat data meja...</p>
      </section>
    );
  }

  if (errorMsg) {
    return (
      <section className="space-y-3 border border-gray-300 p-4">
        <p className="text-sm">{errorMsg}</p>
        <Link to="/" className="inline-block border border-gray-400 px-4 py-2 text-sm">
          Kembali ke Masuk Kode
        </Link>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="space-y-3 border border-gray-300 p-4">
        <h1 className="text-xl font-bold">Sesi Tidak Ditemukan</h1>
        <p className="text-sm text-gray-600">
          Periksa kembali kode sesi meja dari staff.
        </p>
        <Link to="/" className="inline-block border border-gray-400 px-4 py-2 text-sm">
          Kembali ke Masuk Kode
        </Link>
      </section>
    );
  }

  if (session.status === 'closed') {
    return (
      <section className="space-y-4 border border-gray-300 p-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold">Sesi Sudah Ditutup</h1>
          <p className="text-sm text-gray-600">
            {session.tableName} (Kode: {session.code}) sudah selesai dimainkan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/" className="border border-black bg-black px-4 py-2 text-sm text-white">
            Masukkan Kode Baru
          </Link>
          <Link to="/leaderboard" className="border border-gray-400 px-4 py-2 text-sm">
            Lihat Leaderboard
          </Link>
        </div>
      </section>
    );
  }

  if (session.status === 'waiting') {
    return <SessionSetup session={session} onStarted={loadSession} />;
  }

  return (
    <section className="space-y-6">
      <div className="space-y-1 border border-gray-300 p-4">
        <p className="text-xs text-gray-600">Sesi Aktif · {session.ruleSet}</p>
        <h1 className="text-2xl font-bold">{session.tableName}</h1>
        <p className="font-mono text-sm text-gray-700">
          Kode: {session.code} · Ronde: {session.roundCount}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(session.playerNames || []).map((name, idx) => (
          <div key={`${name}-${idx}`} className="border border-gray-300 p-4 text-center">
            <p className="text-sm font-medium">{name}</p>
            <p className="text-3xl font-bold">{session.scores?.[idx] ?? 0}</p>
          </div>
        ))}
      </div>

      <p className="border border-gray-300 bg-gray-50 p-3 text-sm text-gray-700">
        4 pemain sudah terdaftar. Papan skor pencatat ronde (Zimo / Ron / Seri, Undo, dan riwayat) akan ditambahkan di Checkpoint 5.
      </p>
    </section>
  );
}
