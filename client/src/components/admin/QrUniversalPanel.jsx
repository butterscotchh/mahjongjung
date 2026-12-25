import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrUniversalPanel() {
  const defaultUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '';
  const [targetUrl, setTargetUrl] = useState(defaultUrl);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState('');

  useEffect(() => {
    let active = true;
    const cleaned = targetUrl.trim();
    if (!cleaned) {
      setQrDataUrl('');
      setErrorMsg('URL tujuan QR wajib diisi.');
      return undefined;
    }

    QRCode.toDataURL(cleaned, {
      width: 512,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!active) return;
        setQrDataUrl(url);
        setErrorMsg('');
      })
      .catch(() => {
        if (!active) return;
        setQrDataUrl('');
        setErrorMsg('Gagal membuat QR code. Periksa format URL.');
      });

    return () => {
      active = false;
    };
  }, [targetUrl]);

  async function handleCopyUrl() {
    setCopied('');
    try {
      await navigator.clipboard.writeText(targetUrl.trim());
      setCopied('URL disalin.');
    } catch {
      setCopied('Gagal menyalin otomatis. Salin manual dari kolom URL.');
    }
  }

  return (
    <div className="space-y-4 border border-gray-300 p-4">
      <div className="space-y-1">
        <h2 className="text-base font-bold">QR Sticker Universal</h2>
        <p className="text-sm text-gray-600">
          Gunakan 1 gambar QR yang sama untuk semua meja. Pemain akan masuk ke halaman input kode sesi, lalu meja dikenali dari kode yang kamu generate.
        </p>
      </div>

      <div className="space-y-1">
        <label htmlFor="qr-target-url" className="block text-sm font-medium">
          URL Tujuan QR
        </label>
        <input
          id="qr-target-url"
          type="url"
          value={targetUrl}
          onChange={(event) => setTargetUrl(event.target.value)}
          placeholder="https://domain-kamu.com/"
          className="w-full border border-gray-400 px-3 py-2 text-sm focus:border-black focus:outline-none"
        />
      </div>

      {errorMsg && (
        <p className="border border-gray-500 bg-gray-100 p-3 text-sm">{errorMsg}</p>
      )}

      {qrDataUrl && (
        <div className="flex flex-col items-start gap-4 border border-gray-300 p-4 sm:flex-row sm:items-center">
          <img
            src={qrDataUrl}
            alt="QR Code Universal Mahjong"
            className="h-56 w-56 border border-gray-300 bg-white"
          />
          <div className="space-y-3 text-sm">
            <p className="font-semibold">Scan untuk Mulai Main</p>
            <p className="break-all text-gray-600">{targetUrl.trim()}</p>
            <div className="flex flex-wrap gap-2">
              <a
                href={qrDataUrl}
                download="qr-mahjong-universal.png"
                className="border border-black bg-black px-4 py-2 text-xs font-medium text-white hover:bg-gray-800"
              >
                Download PNG
              </a>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="border border-gray-400 px-4 py-2 text-xs hover:bg-gray-100"
              >
                Salin URL
              </button>
            </div>
            {copied && <p className="text-xs text-gray-700">{copied}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
