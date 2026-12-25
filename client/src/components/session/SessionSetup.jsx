import React, { useState } from 'react';
import {
  lookupPublicPlayerByKey,
  startSessionWithPlayers,
} from '../../../../server/services/sessionsService.js';
import { LIMITS } from '../../utils/constants.js';
import {
  buildMaskedContact,
  buildPlayerKey,
  normalizeEmail,
  normalizePhone,
} from '../../utils/playerId.js';

const SEAT_LABELS = ['Timur (East)', 'Selatan (South)', 'Barat (West)', 'Utara (North)'];

function createEmptySeats() {
  return SEAT_LABELS.map((seatLabel) => ({
    seatLabel,
    contactType: 'phone',
    contactRaw: '',
    displayName: '',
    lookupNote: '',
  }));
}

export default function SessionSetup({ session, onStarted }) {
  const [ruleSet, setRuleSet] = useState('HK');
  const [seats, setSeats] = useState(createEmptySeats);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateSeat(index, patch) {
    setSeats((prev) =>
      prev.map((seat, idx) => (idx === index ? { ...seat, ...patch } : seat))
    );
  }

  function validateSeatContact(seat) {
    if (seat.contactType === 'phone') {
      const normalized = normalizePhone(seat.contactRaw);
      if (normalized.length < 8 || normalized.length > 16) {
        return { valid: false, value: '', error: 'No. HP tidak valid (minimal 8 digit).' };
      }
      return { valid: true, value: normalized, error: '' };
    }

    const normalized = normalizeEmail(seat.contactRaw);
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return { valid: false, value: '', error: 'Format email tidak valid.' };
    }
    if (normalized.length > LIMITS.CONTACT_VALUE_MAX) {
      return { valid: false, value: '', error: 'Email terlalu panjang.' };
    }
    return { valid: true, value: normalized, error: '' };
  }

  async function handleContactBlur(index) {
    const seat = seats[index];
    const check = validateSeatContact(seat);
    if (!check.valid) {
      updateSeat(index, { lookupNote: '' });
      return;
    }

    try {
      const playerKey = await buildPlayerKey(seat.contactType, check.value);
      const found = await lookupPublicPlayerByKey(playerKey);
      if (found) {
        updateSeat(index, {
          displayName: seat.displayName.trim() ? seat.displayName : found.displayName,
          lookupNote: `Terdaftar (${found.xp} XP, ${found.totalSessions} sesi)`,
        });
      } else {
        updateSeat(index, { lookupNote: 'Pemain baru (akan otomatis terdaftar).' });
      }
    } catch {
      updateSeat(index, { lookupNote: '' });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg('');

    const prepared = [];
    const seenKeys = new Set();

    for (let i = 0; i < seats.length; i += 1) {
      const seat = seats[i];
      const check = validateSeatContact(seat);
      if (!check.valid) {
        setErrorMsg(`${seat.seatLabel}: ${check.error}`);
        return;
      }

      const cleanName = seat.displayName.trim();
      if (!cleanName) {
        setErrorMsg(`${seat.seatLabel}: Nama pemain wajib diisi.`);
        return;
      }

      const playerKey = await buildPlayerKey(seat.contactType, check.value);
      if (seenKeys.has(playerKey)) {
        setErrorMsg('No. HP atau Email tidak boleh sama antar pemain di satu meja.');
        return;
      }
      seenKeys.add(playerKey);

      prepared.push({
        playerKey,
        contactType: seat.contactType,
        contactValue: check.value,
        maskedContact: buildMaskedContact(seat.contactType, check.value),
        displayName: cleanName.slice(0, LIMITS.PLAYER_NAME_MAX),
      });
    }

    setSubmitting(true);
    try {
      await startSessionWithPlayers({
        session,
        ruleSet,
        players: prepared,
      });
      onStarted();
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : 'Gagal memulai sesi permainan.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-1 border border-gray-300 p-4">
        <p className="text-xs text-gray-600">Terhubung ke Meja</p>
        <h1 className="text-2xl font-bold">{session.tableName}</h1>
        <p className="font-mono text-sm text-gray-700">Kode: {session.code}</p>
      </div>

      <div className="space-y-2">
        <h2 className="text-base font-bold">1. Pilih Aturan Main</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRuleSet('HK')}
            className={
              ruleSet === 'HK'
                ? 'border-2 border-black bg-black p-4 text-left text-white'
                : 'border border-gray-400 bg-white p-4 text-left text-black hover:bg-gray-50'
            }
          >
            <p className="text-base font-bold">HK</p>
            <p className={ruleSet === 'HK' ? 'text-xs text-gray-200' : 'text-xs text-gray-600'}>
              Hong Kong (default 0 fan / chicken hand)
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRuleSet('MCR')}
            className={
              ruleSet === 'MCR'
                ? 'border-2 border-black bg-black p-4 text-left text-white'
                : 'border border-gray-400 bg-white p-4 text-left text-black hover:bg-gray-50'
            }
          >
            <p className="text-base font-bold">MCR</p>
            <p className={ruleSet === 'MCR' ? 'text-xs text-gray-200' : 'text-xs text-gray-600'}>
              Mahjong Cina (default 8 fan / bisa 0 fan)
            </p>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-base font-bold">2. Daftar 4 Pemain</h2>
          <p className="text-xs text-gray-600">
            Pilih No. HP atau Email untuk masing-masing pemain. Gunakan kontak yang sama di sesi berikutnya agar XP terkumpul di satu akun.
          </p>
        </div>

        <div className="space-y-3">
          {seats.map((seat, index) => (
            <div key={seat.seatLabel} className="space-y-3 border border-gray-300 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">{seat.seatLabel}</p>
                <div className="flex border border-gray-400">
                  <button
                    type="button"
                    onClick={() =>
                      updateSeat(index, {
                        contactType: 'phone',
                        contactRaw: '',
                        lookupNote: '',
                      })
                    }
                    className={
                      seat.contactType === 'phone'
                        ? 'bg-black px-3 py-1 text-xs font-medium text-white'
                        : 'bg-white px-3 py-1 text-xs text-black hover:bg-gray-100'
                    }
                  >
                    No. HP
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSeat(index, {
                        contactType: 'email',
                        contactRaw: '',
                        lookupNote: '',
                      })
                    }
                    className={
                      seat.contactType === 'email'
                        ? 'bg-black px-3 py-1 text-xs font-medium text-white'
                        : 'bg-white px-3 py-1 text-xs text-black hover:bg-gray-100'
                    }
                  >
                    Email
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor={`seat-contact-${index}`} className="block text-xs font-medium">
                    {seat.contactType === 'phone' ? 'No. HP' : 'Email'}
                  </label>
                  <input
                    id={`seat-contact-${index}`}
                    type={seat.contactType === 'phone' ? 'tel' : 'email'}
                    value={seat.contactRaw}
                    onChange={(event) =>
                      updateSeat(index, { contactRaw: event.target.value, lookupNote: '' })
                    }
                    onBlur={() => handleContactBlur(index)}
                    placeholder={
                      seat.contactType === 'phone' ? 'Contoh: 08123456789' : 'nama@email.com'
                    }
                    required
                    className="w-full border border-gray-400 px-3 py-2 text-base focus:border-black focus:outline-none"
                  />
                  {seat.lookupNote && (
                    <p className="text-xs text-gray-600">{seat.lookupNote}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label htmlFor={`seat-name-${index}`} className="block text-xs font-medium">
                    Nama Pemain
                  </label>
                  <input
                    id={`seat-name-${index}`}
                    type="text"
                    value={seat.displayName}
                    onChange={(event) =>
                      updateSeat(index, { displayName: event.target.value })
                    }
                    maxLength={LIMITS.PLAYER_NAME_MAX}
                    placeholder="Nama panggilan"
                    required
                    className="w-full border border-gray-400 px-3 py-2 text-base focus:border-black focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {errorMsg && (
        <p className="border border-gray-500 bg-gray-100 p-3 text-sm text-black">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full border border-black bg-black px-4 py-4 text-lg font-bold text-white hover:bg-gray-800 disabled:opacity-50"
      >
        {submitting ? 'Memulai Sesi...' : 'Mulai Main'}
      </button>
    </form>
  );
}
