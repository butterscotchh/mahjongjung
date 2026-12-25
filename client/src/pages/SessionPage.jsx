import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchSession } from '../../../server/services/sessionsService.js';
import { XP_RULES } from '../utils/constants.js';
import { formatSignedPoints } from '../utils/scoring.js';
import SessionSetup from '../components/session/SessionSetup.jsx';
import ScoreBoard from '../components/session/ScoreBoard.jsx';

export default function SessionPage() {
  const { sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [closedSummary, setClosedSummary] = useState(null);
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

  function handleSessionSync(patch) {
    setSession((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  function handleSessionClosed(result) {
    setClosedSummary(result);
    setSession((prev) =>
      prev ? { ...prev, status: 'closed', roundCount: result.roundCount } : prev
    );
  }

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
    const names = Array.isArray(session.playerNames) ? session.playerNames : [];
    const scores = Array.isArray(session.scores) ? session.scores : [0, 0, 0, 0];
    const roundsPlayed = closedSummary?.roundCount ?? (Number(session.roundCount) || 0);
    const earnedXp =
      closedSummary?.xpEarned ??
      XP_RULES.SESSION_COMPLETED + roundsPlayed * XP_RULES.PER_ROUND;

    return (
      <section className="space-y-5 border border-gray-300 p-4">
        <div className="space-y-1">
          <p className="text-xs text-gray-600">Sesi Selesai · {session.ruleSet || '-'}</p>
          <h1 className="text-2xl font-bold">{session.tableName}</h1>
          <p className="font-mono text-sm text-gray-700">
            Kode: {session.code} · Total Ronde: {roundsPlayed}
          </p>
        </div>

        {names.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {names.map((name, idx) => (
              <div key={`${name}-${idx}`} className="border border-gray-300 p-3 text-center">
                <p className="text-sm font-medium">{name}</p>
                <p className="font-mono text-2xl font-bold">
                  {formatSignedPoints(scores[idx] ?? 0)}
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="border border-gray-300 bg-gray-50 p-3 text-sm">
          {closedSummary
            ? `Sesi selesai dan langsung masuk leaderboard. Setiap pemain mendapat +${earnedXp} XP (+${XP_RULES.SESSION_COMPLETED} XP sesi + ${roundsPlayed * XP_RULES.PER_ROUND} XP dari ${roundsPlayed} ronde).`
            : 'Sesi ini sudah selesai dimainkan dan tidak dapat diubah lagi.'}
        </p>

        <div className="flex flex-wrap gap-2">
          <Link to="/leaderboard" className="border border-black bg-black px-4 py-2 text-sm font-medium text-white">
            Lihat Leaderboard
          </Link>
          <Link to="/" className="border border-gray-400 px-4 py-2 text-sm">
            Masukkan Kode Baru
          </Link>
        </div>
      </section>
    );
  }

  if (session.status === 'waiting') {
    return <SessionSetup session={session} onStarted={loadSession} />;
  }

  return (
    <ScoreBoard
      session={session}
      onSessionSync={handleSessionSync}
      onSessionClosed={handleSessionClosed}
    />
  );
}
