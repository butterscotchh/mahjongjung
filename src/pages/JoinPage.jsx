import React, { useState } from 'react';

export default function JoinPage() {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setMessage('Kode meja wajib diisi.');
      return;
    }
    setMessage(`Kode "${cleaned}" diterima (validasi ke database akan dihubungkan di Checkpoint 2 & 4).`);
  }

  return (
    <section className="mx-auto max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Masukkan Kode Meja</h1>
        <p className="text-sm text-gray-600">
          Minta kode sesi ke staff untuk meja yang sedang kamu pakai.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 border border-gray-300 p-4">
        <div className="space-y-1">
          <label htmlFor="session-code" className="block text-sm font-medium">
            Kode Sesi
          </label>
          <input
            id="session-code"
            type="text"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="Contoh: A1B2C3"
            autoComplete="off"
            className="w-full border border-gray-400 px-3 py-3 text-lg uppercase tracking-widest focus:border-black focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full border border-black bg-black px-4 py-3 text-base font-medium text-white hover:bg-gray-800"
        >
          Lanjut
        </button>

        {message && (
          <p className="border border-gray-300 bg-gray-50 p-3 text-sm text-gray-800">
            {message}
          </p>
        )}
      </form>
    </section>
  );
}
