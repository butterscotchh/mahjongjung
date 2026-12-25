import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchLeaderboard } from '../../../server/services/leaderboardService.js';
import { XP_RULES } from '../utils/constants.js';

export default function LeaderboardPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const items = await fetchLeaderboard();
      setEntries(items || []);
    } catch {
      setErrorMsg('Gagal memuat leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">Leaderboard</h1>
          <p className="text-sm text-gray-600">
            Urutan pemain berdasarkan total XP (+{XP_RULES.SESSION_COMPLETED} XP per sesi selesai, +{XP_RULES.PER_ROUND} XP per ronde).
          </p>
        </div>
        <button
          type="button"
          onClick={loadLeaderboard}
          disabled={loading}
          className="border border-gray-400 px-3 py-1.5 text-xs hover:bg-gray-100 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {errorMsg && (
        <p className="border border-gray-500 bg-gray-100 p-3 text-sm">{errorMsg}</p>
      )}

      <div className="overflow-x-auto border border-gray-300">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gray-300 bg-gray-100">
              <th className="px-3 py-2 font-semibold">#</th>
              <th className="px-3 py-2 font-semibold">Nama</th>
              <th className="px-3 py-2 font-semibold">Kontak</th>
              <th className="px-3 py-2 font-semibold">XP</th>
              <th className="px-3 py-2 font-semibold">Sesi</th>
              <th className="px-3 py-2 font-semibold">Ronde</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-600">
                  Memuat leaderboard...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-600">
                  Belum ada data pemain.
                </td>
              </tr>
            ) : (
              entries.map((entry, idx) => (
                <tr key={entry.id} className="border-t border-gray-200">
                  <td className="px-3 py-2 font-mono">{idx + 1}</td>
                  <td className="px-3 py-2 font-medium">{entry.displayName}</td>
                  <td className="px-3 py-2 text-gray-600">
                    {entry.maskedContact}
                  </td>
                  <td className="px-3 py-2 font-mono font-bold">{entry.xp}</td>
                  <td className="px-3 py-2 font-mono">{entry.totalSessions}</td>
                  <td className="px-3 py-2 font-mono">{entry.totalRounds}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div>
        <Link to="/" className="inline-block border border-gray-400 px-4 py-2 text-sm hover:bg-gray-100">
          Masuk Kode Meja
        </Link>
      </div>
    </section>
  );
}
