import React, { useCallback, useEffect, useState } from 'react';
import {
  deletePlayerByAdmin,
  fetchPlayersForAdmin,
} from '../../../../server/services/usersService.js';

export default function UsersPanel() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState('');
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const items = await fetchPlayersForAdmin();
      setUsers(items || []);
    } catch {
      setErrorMsg('Gagal memuat daftar user.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function handleDelete(player) {
    setFeedback('');
    setErrorMsg('');
    setBusyId(player.id);
    try {
      await deletePlayerByAdmin(player.id);
      setUsers((prev) => prev.filter((item) => item.id !== player.id));
      setConfirmDeleteId('');
      setFeedback(`User "${player.displayName}" dihapus dari sistem dan leaderboard.`);
    } catch {
      setErrorMsg('Gagal menghapus user.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          XP dihitung otomatis oleh sistem (+10 XP/sesi, +1 XP/ronde) dan tidak dapat diubah.
        </p>
        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="border border-gray-400 px-3 py-1.5 text-xs hover:bg-gray-100 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {feedback && (
        <p className="border border-gray-300 bg-gray-50 p-3 text-sm">{feedback}</p>
      )}
      {errorMsg && (
        <p className="border border-gray-500 bg-gray-100 p-3 text-sm">{errorMsg}</p>
      )}

      <div className="overflow-x-auto border border-gray-300">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gray-300 bg-gray-100">
              <th className="px-3 py-2 font-semibold">Nama</th>
              <th className="px-3 py-2 font-semibold">Tipe</th>
              <th className="px-3 py-2 font-semibold">Kontak</th>
              <th className="px-3 py-2 font-semibold">XP</th>
              <th className="px-3 py-2 font-semibold">Sesi</th>
              <th className="px-3 py-2 font-semibold">Ronde</th>
              <th className="px-3 py-2 font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-gray-600">
                  Memuat daftar user...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-gray-600">
                  Belum ada user terdaftar.
                </td>
              </tr>
            ) : (
              users.map((player) => {
                const isBusy = busyId === player.id;
                return (
                  <tr key={player.id} className="border-t border-gray-200">
                    <td className="px-3 py-2 font-medium">{player.displayName}</td>
                    <td className="px-3 py-2">
                      {player.contactType === 'phone' ? 'No. HP' : 'Email'}
                    </td>
                    <td className="px-3 py-2 break-all">{player.contactValue}</td>
                    <td className="px-3 py-2 font-semibold">{player.xp}</td>
                    <td className="px-3 py-2">{player.totalSessions}</td>
                    <td className="px-3 py-2">{player.totalRounds}</td>
                    <td className="px-3 py-2">
                      {confirmDeleteId === player.id ? (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(player)}
                            className="border border-black bg-black px-2 py-1 text-xs text-white"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId('')}
                            className="border border-gray-400 px-2 py-1 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(player.id)}
                          className="border border-gray-400 px-2 py-1 text-xs hover:bg-gray-100"
                        >
                          Hapus
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
