import React, { useState } from 'react';

export default function AdminPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  function handleLogin(event) {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setMessage('Email dan password wajib diisi.');
      return;
    }
    setMessage('Autentikasi admin akan dihubungkan di Checkpoint 2.');
  }

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Panel Admin</h1>
        <p className="text-sm text-gray-600">
          Masuk untuk mengelola meja, kode sesi, QR universal, dan daftar user.
        </p>
      </div>

      <form onSubmit={handleLogin} className="max-w-md space-y-4 border border-gray-300 p-4">
        <div className="space-y-1">
          <label htmlFor="admin-email" className="block text-sm font-medium">
            Email
          </label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@contoh.com"
            autoComplete="username"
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
            placeholder="••••••••"
            autoComplete="current-password"
            className="w-full border border-gray-400 px-3 py-2 text-base focus:border-black focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full border border-black bg-black px-4 py-2 text-base font-medium text-white hover:bg-gray-800"
        >
          Masuk
        </button>

        {message && (
          <p className="border border-gray-300 bg-gray-50 p-3 text-sm text-gray-800">
            {message}
          </p>
        )}
      </form>

      <div className="space-y-2 border-t border-gray-300 pt-4">
        <h2 className="text-sm font-semibold uppercase text-gray-700">
          Modul Admin (Checkpoint Berikutnya)
        </h2>
        <ul className="list-inside list-disc space-y-1 text-sm text-gray-600">
          <li>Manajemen Meja &amp; Generate Kode Sesi</li>
          <li>QR Sticker Universal (mengarah ke halaman /)</li>
          <li>Daftar User &amp; Hapus User</li>
        </ul>
      </div>
    </section>
  );
}
