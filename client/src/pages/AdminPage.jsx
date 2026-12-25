import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminPage() {
  const { user, isAdmin, authReady, authError, loginWithGoogle, logout } = useAuth();

  if (!authReady) {
    return (
      <section className="space-y-2">
        <h1 className="text-2xl font-bold">Panel Admin</h1>
        <p className="text-sm text-gray-600">Memeriksa status login...</p>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Panel Admin</h1>
        <p className="text-sm text-gray-600">
          Masuk dengan akun Google admin untuk mengelola meja, kode sesi, QR universal, dan daftar user.
        </p>
      </div>

      {!user ? (
        <div className="max-w-md space-y-4 border border-gray-300 p-4">
          <button
            type="button"
            onClick={loginWithGoogle}
            className="w-full border border-black bg-black px-4 py-3 text-base font-medium text-white hover:bg-gray-800"
          >
            Masuk dengan Google
          </button>

          {authError && (
            <p className="border border-gray-300 bg-gray-50 p-3 text-sm text-gray-800">
              {authError}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border border-gray-300 p-4">
            <div className="space-y-0.5 text-sm">
              <p className="font-semibold">{user.displayName || user.email}</p>
              <p className="text-gray-600">{user.email}</p>
              <p className="text-gray-700">
                Status akses: {isAdmin ? 'Admin' : 'Bukan Admin'}
              </p>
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
            <p className="border border-gray-300 bg-gray-50 p-3 text-sm text-gray-800">
              {authError}
            </p>
          )}

          {isAdmin && (
            <div className="space-y-2 border border-gray-300 p-4">
              <h2 className="text-base font-semibold">Modul Admin (Siap di Checkpoint 3)</h2>
              <ul className="list-inside list-disc space-y-1 text-sm text-gray-600">
                <li>Manajemen Meja &amp; Generate Kode Sesi</li>
                <li>QR Sticker Universal (mengarah ke halaman /)</li>
                <li>Daftar User &amp; Hapus User</li>
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
