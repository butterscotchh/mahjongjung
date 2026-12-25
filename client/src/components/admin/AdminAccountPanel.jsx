import React, { useCallback, useEffect, useState } from 'react';
import {
  changeAdminPassword,
  createAdminAccount,
  fetchAdmins,
  removeAdminRecord,
} from '../../../../server/services/adminAuthService.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminAccountPanel() {
  const { user, formatAuthError } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [createMessage, setCreateMessage] = useState('');
  const [createError, setCreateError] = useState('');
  const [createBusy, setCreateBusy] = useState(false);

  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(true);
  const [adminsError, setAdminsError] = useState('');
  const [confirmRemoveId, setConfirmRemoveId] = useState('');
  const [removeBusyId, setRemoveBusyId] = useState('');

  const loadAdmins = useCallback(async () => {
    setAdminsLoading(true);
    setAdminsError('');
    try {
      const items = await fetchAdmins();
      setAdmins(items || []);
    } catch {
      setAdminsError('Gagal memuat daftar admin.');
    } finally {
      setAdminsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  async function handleChangePassword(event) {
    event.preventDefault();
    setPwMessage('');
    setPwError('');

    if (newPassword.length < 6) {
      setPwError('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Konfirmasi password baru tidak sama.');
      return;
    }

    setPwBusy(true);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMessage('Password berhasil diubah.');
    } catch (error) {
      setPwError(formatAuthError(error));
    } finally {
      setPwBusy(false);
    }
  }

  async function handleCreateAdmin(event) {
    event.preventDefault();
    setCreateMessage('');
    setCreateError('');

    setCreateBusy(true);
    try {
      const created = await createAdminAccount({
        email: newAdminEmail,
        password: newAdminPassword,
        displayName: newAdminName,
      });
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setCreateMessage(`Admin baru "${created.email}" berhasil ditambahkan.`);
      await loadAdmins();
    } catch (error) {
      setCreateError(formatAuthError(error));
    } finally {
      setCreateBusy(false);
    }
  }

  async function handleRemoveAdmin(adminUid) {
    setAdminsError('');
    setRemoveBusyId(adminUid);
    try {
      await removeAdminRecord(adminUid);
      setAdmins((prev) => prev.filter((item) => item.id !== adminUid));
      setConfirmRemoveId('');
    } catch (error) {
      setAdminsError(error instanceof Error ? error.message : 'Gagal mencabut akses admin.');
    } finally {
      setRemoveBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleChangePassword} className="max-w-md space-y-3 border border-gray-300 p-4">
        <h2 className="text-base font-bold">Ganti Password</h2>

        <div className="space-y-1">
          <label htmlFor="pw-current" className="block text-sm font-medium">
            Password Lama
          </label>
          <input
            id="pw-current"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            autoComplete="current-password"
            required
            className="w-full border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="pw-new" className="block text-sm font-medium">
            Password Baru
          </label>
          <input
            id="pw-new"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            autoComplete="new-password"
            required
            minLength={6}
            className="w-full border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="pw-confirm" className="block text-sm font-medium">
            Ulangi Password Baru
          </label>
          <input
            id="pw-confirm"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
            minLength={6}
            className="w-full border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={pwBusy}
          className="border border-black bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {pwBusy ? 'Menyimpan...' : 'Simpan Password'}
        </button>

        {pwMessage && (
          <p className="border border-gray-300 bg-gray-50 p-2 text-sm">{pwMessage}</p>
        )}
        {pwError && (
          <p className="border border-gray-500 bg-gray-100 p-2 text-sm">{pwError}</p>
        )}
      </form>

      <form onSubmit={handleCreateAdmin} className="max-w-md space-y-3 border border-gray-300 p-4">
        <div className="space-y-1">
          <h2 className="text-base font-bold">Daftar Admin Baru</h2>
          <p className="text-xs text-gray-600">
            Admin baru langsung dapat login di halaman /admin dengan email dan password ini. Sesi login kamu tidak akan keluar.
          </p>
        </div>

        <div className="space-y-1">
          <label htmlFor="new-admin-name" className="block text-sm font-medium">
            Nama (opsional)
          </label>
          <input
            id="new-admin-name"
            type="text"
            value={newAdminName}
            onChange={(event) => setNewAdminName(event.target.value)}
            maxLength={60}
            placeholder="Contoh: Staff Kasir"
            className="w-full border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="new-admin-email" className="block text-sm font-medium">
            Email Admin Baru
          </label>
          <input
            id="new-admin-email"
            type="email"
            value={newAdminEmail}
            onChange={(event) => setNewAdminEmail(event.target.value)}
            required
            placeholder="staff@contoh.com"
            className="w-full border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="new-admin-pw" className="block text-sm font-medium">
            Password Awal
          </label>
          <input
            id="new-admin-pw"
            type="password"
            value={newAdminPassword}
            onChange={(event) => setNewAdminPassword(event.target.value)}
            required
            minLength={6}
            placeholder="Minimal 6 karakter"
            className="w-full border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={createBusy}
          className="border border-black bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {createBusy ? 'Membuat...' : 'Tambah Admin'}
        </button>

        {createMessage && (
          <p className="border border-gray-300 bg-gray-50 p-2 text-sm">{createMessage}</p>
        )}
        {createError && (
          <p className="border border-gray-500 bg-gray-100 p-2 text-sm">{createError}</p>
        )}
      </form>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Daftar Admin Terdaftar</h2>
          <button
            type="button"
            onClick={loadAdmins}
            disabled={adminsLoading}
            className="border border-gray-400 px-3 py-1 text-xs hover:bg-gray-100 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {adminsError && (
          <p className="border border-gray-500 bg-gray-100 p-2 text-sm">{adminsError}</p>
        )}

        <div className="overflow-x-auto border border-gray-300">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-300 bg-gray-100">
                <th className="px-3 py-2 font-semibold">Email</th>
                <th className="px-3 py-2 font-semibold">Nama</th>
                <th className="px-3 py-2 font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {adminsLoading ? (
                <tr>
                  <td colSpan={3} className="px-3 py-4 text-center text-gray-600">
                    Memuat...
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-4 text-center text-gray-600">
                    Belum ada dokumen di koleksi admins.
                  </td>
                </tr>
              ) : (
                admins.map((item) => (
                  <tr key={item.id} className="border-t border-gray-200">
                    <td className="px-3 py-2 break-all">{item.email}</td>
                    <td className="px-3 py-2">{item.displayName || '-'}</td>
                    <td className="px-3 py-2">
                      {item.id === user?.uid ? (
                        <span className="text-xs text-gray-500">Akun aktif</span>
                      ) : confirmRemoveId === item.id ? (
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={removeBusyId === item.id}
                            onClick={() => handleRemoveAdmin(item.id)}
                            className="border border-black bg-black px-2 py-1 text-xs text-white"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveId('')}
                            className="border border-gray-400 px-2 py-1 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(item.id)}
                          className="border border-gray-400 px-2 py-1 text-xs hover:bg-gray-100"
                        >
                          Cabut Akses
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
