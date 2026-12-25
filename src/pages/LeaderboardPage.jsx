import React from 'react';

export default function LeaderboardPage() {
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Leaderboard</h1>
        <p className="text-sm text-gray-600">
          Urutan pemain berdasarkan total XP (+10 XP per sesi selesai, +1 XP per ronde).
        </p>
      </div>

      <div className="overflow-x-auto border border-gray-300">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-gray-300 bg-gray-100">
              <th className="px-3 py-2 font-semibold">#</th>
              <th className="px-3 py-2 font-semibold">Nama</th>
              <th className="px-3 py-2 font-semibold">No. HP</th>
              <th className="px-3 py-2 font-semibold">XP</th>
              <th className="px-3 py-2 font-semibold">Sesi</th>
              <th className="px-3 py-2 font-semibold">Ronde</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={6} className="px-3 py-6 text-center text-gray-600">
                Belum ada data pemain.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
