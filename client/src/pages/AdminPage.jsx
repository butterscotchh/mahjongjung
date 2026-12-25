import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import TablesPanel from '../components/admin/TablesPanel.jsx';
import QrUniversalPanel from '../components/admin/QrUniversalPanel.jsx';
import UsersPanel from '../components/admin/UsersPanel.jsx';
import AdminAccountPanel from '../components/admin/AdminAccountPanel.jsx';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/constants.js';

const TABS = [
  { id: 'tables', label: 'Meja & Kode' },
  { id: 'qr', label: 'QR Universal' },
  { id: 'users', label: 'Daftar User' },
  { id: 'account', label: 'Akun Admin' },
];

export default function AdminPage() {
  const { user, isAdmin, authReady, authError, loginWithEmail, sendVerification, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('tables');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setVerifyNotice('');
    try {
      await loginWithEmail(email, password);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendVerification() {
    const ok = await sendVerification();
    if (ok) {
      setVerifyNotice('Link verifikasi dikirim ke email. Setelah klik link, keluar lalu masuk lagi.');
    }
  }

  if (!authReady) {
    return (
      <section className="space-y-2">
        <h1 className="text-2xl font-bold">Panel Admin</h1>
        <p className="text-sm text-gray-600">Memeriksa status login...</p>
      </section>
    );
  }

  const showVerifyHelper =
    Boolean(user) &&
    !isAdmin &&
    user.email === BOOTSTRAPPED_ADMIN_EMAIL &&
    !user.emailVerified;

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Panel Admin</h1>
        <p className="text-sm text-gray-600">
          Kelola meja mahjong, kode sesi unik, QR sticker universal, daftar user, dan akun admin.
        </p>
      </div>

      {!user ? (
        <form onSubmit={handleSubmit} className="max-w-md space-y-4 border border-gray-300 p-4">
          <div className="space-y-1">
            <label htmlFor="admin-email" className="block text-sm font-medium">
              Email Admin
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
              placeholder="admin@contoh.com"
              className="w-full border border-gray-400 px-3 py-2 text-base focus:border-black focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="admin-password" className="block text-sm font-medium">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              placeholder="••••••••"
              className="w-full border border-gray-400 px-3 py-2 text-base focus:border-black focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full border border-black bg-black px-4 py-3 text-base font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {submitting ? 'Memproses...' : 'Masuk'}
          </button>

          {authError && (
            <p className="border border-gray-500 bg-gray-100 p-3 text-sm text-black">
              {authError}
            </p>
          )}
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-gray-300 p-4">
            <div className="space-y-0.5 text-sm">
              <p className="font-semibold">{user.email}</p>
              <p className="text-gray-700">
                Status akses: {isAdmin ? 'Admin' : 'Bukan Admin'}
              </p>
              {!isAdmin && (
                <p className="text-xs text-gray-600">UID: {user.uid}</p>
              )}
            </div>
            <button
              type="button"
              onClick={logout}
              className="border border-gray-400 px-4 py-2 text-sm font-medium hover:bg-gray-100"
            >
              Keluar
            </button>
          </div>

          {authError && (
            <p className="border border-gray-500 bg-gray-100 p-3 text-sm text-black">
              {authError}
            </p>
          )}

          {showVerifyHelper && (
            <div className="space-y-2 border border-gray-300 p-4 text-sm">
              <p>
                Untuk mengaktifkan akun admin utama pertama kali, klik tombol verifikasi email atau tambahkan UID di atas ke koleksi <code>admins</code> di Firestore.
              </p>
              <button
                type="button"
                onClick={handleSendVerification}
                className="border border-black px-3 py-2 text-xs font-medium hover:bg-gray-100"
              >
                Kirim Email Verifikasi
              </button>
              {verifyNotice && <p className="text-xs text-gray-700">{verifyNotice}</p>}
            </div>
          )}

          {isAdmin && (
            <div className="space-y-4">
              <div className="flex flex-wrap border-b border-gray-300">
                {TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={
                      activeTab === tab.id
                        ? 'border-b-2 border-black px-4 py-2 text-sm font-semibold text-black'
                        : 'px-4 py-2 text-sm text-gray-600 hover:text-black'
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'tables' && <TablesPanel />}
              {activeTab === 'qr' && <QrUniversalPanel />}
              {activeTab === 'users' && <UsersPanel />}
              {activeTab === 'account' && <AdminAccountPanel />}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
