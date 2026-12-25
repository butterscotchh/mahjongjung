import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { lookupSessionCode } from '../../../server/services/sessionsService.js';

export default function JoinPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg('');
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg('Kode meja wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const codeDoc = await lookupSessionCode(cleaned);
      if (!codeDoc) {
        setErrorMsg('Kode tidak ditemukan. Periksa kembali kode dari staff.');
        return;
      }
      if (codeDoc.status === 'closed') {
        setErrorMsg('Kode sesi ini sudah ditutup. Minta kode baru ke staff.');
        return;
      }
      navigate(`/session/${codeDoc.sessionId}`);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal memeriksa kode sesi.'
      );
    } finally {
      setSubmitting(false);
    }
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
            placeholder="Contoh: MJ4829"
            autoComplete="off"
            maxLength={12}
            className="w-full border border-gray-400 px-3 py-3 font-mono text-xl uppercase tracking-widest focus:border-black focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full border border-black bg-black px-4 py-3 text-base font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {submitting ? 'Memeriksa...' : 'Lanjut'}
        </button>

        {errorMsg && (
          <p className="border border-gray-500 bg-gray-100 p-3 text-sm text-black">
            {errorMsg}
          </p>
        )}
      </form>
    </section>
  );
}
