import React, { useEffect, useState } from 'react';
import {
  recordRound,
  subscribeRounds,
  undoLastRound,
} from '../../../../server/services/roundsService.js';
import { closeSessionAndAwardXp } from '../../../../server/services/leaderboardService.js';
import { XP_RULES } from '../../utils/constants.js';
import { formatSignedPoints } from '../../utils/scoring.js';
import RoundForm from './RoundForm.jsx';

export default function ScoreBoard({ session, onSessionSync, onSessionClosed }) {
  const [rounds, setRounds] = useState([]);
  const [roundsLoading, setRoundsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [closeBusy, setCloseBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const playerNames = Array.isArray(session.playerNames) ? session.playerNames : [];
  const scores = Array.isArray(session.scores) ? session.scores : [0, 0, 0, 0];
  const roundCount = Number(session.roundCount) || 0;
  const projectedXp = XP_RULES.SESSION_COMPLETED + roundCount * XP_RULES.PER_ROUND;
  const latestRound = rounds.length > 0 ? rounds[0] : null;

  useEffect(() => {
    const unsubscribe = subscribeRounds(
      session.id,
      (items) => {
        setRounds(items);
        setRoundsLoading(false);
      },
      () => {
        setRoundsLoading(false);
        setErrorMsg('Gagal memuat riwayat ronde.');
      }
    );
    return unsubscribe;
  }, [session.id]);

  async function handleSaveRound(roundInput) {
    setFeedback('');
    setErrorMsg('');
    const result = await recordRound({
      session,
      ...roundInput,
    });
    onSessionSync({
      scores: result.scores,
      roundCount: result.roundNumber,
    });
    setShowForm(false);
    setFeedback(`Ronde #${result.roundNumber} disimpan.`);
  }

  async function handleConfirmUndo() {
    if (!latestRound) return;
    setFeedback('');
    setErrorMsg('');
    setUndoBusy(true);
    try {
      const result = await undoLastRound({
        session,
        lastRound: latestRound,
      });
      onSessionSync({
        scores: result.scores,
        roundCount: result.roundCount,
      });
      setConfirmUndo(false);
      setFeedback(`Ronde #${latestRound.roundNumber} dibatalkan.`);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal membatalkan ronde.');
    } finally {
      setUndoBusy(false);
    }
  }

  async function handleConfirmClose() {
    setFeedback('');
    setErrorMsg('');
    setCloseBusy(true);
    try {
      const result = await closeSessionAndAwardXp(session.id);
      setConfirmClose(false);
      if (onSessionClosed) {
        onSessionClosed(result);
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal mengakhiri sesi.');
    } finally {
      setCloseBusy(false);
    }
  }

  function describeRound(round) {
    if (round.type === 'draw') {
      return 'Seri / Draw';
    }
    const winner = playerNames[round.winnerIndex] || '-';
    if (round.type === 'zimo') {
      return `${winner} · Zimo · ${round.fan} fan`;
    }
    const discarder = playerNames[round.discarderIndex] || '-';
    return `${winner} · Ron dari ${discarder} · ${round.fan} fan`;
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border border-gray-300 p-4">
        <div className="space-y-0.5">
          <p className="text-xs text-gray-600">Sesi Aktif · {session.ruleSet}</p>
          <h1 className="text-2xl font-bold">{session.tableName}</h1>
          <p className="font-mono text-sm text-gray-700">
            Kode: {session.code} · Total Ronde: {roundCount}
          </p>
        </div>
      </div>

      {/* 4 Kartu Skor Besar */}
      <div className="grid grid-cols-2 gap-3">
        {playerNames.map((name, idx) => (
          <div key={`${name}-${idx}`} className="border border-gray-400 p-4 text-center">
            <p className="truncate text-sm font-medium text-gray-700">{name}</p>
            <p className="mt-1 font-mono text-4xl font-bold">
              {formatSignedPoints(scores[idx] ?? 0)}
            </p>
          </div>
        ))}
      </div>

      {feedback && (
        <p className="border border-gray-300 bg-gray-50 p-3 text-sm">{feedback}</p>
      )}
      {errorMsg && (
        <p className="border border-gray-500 bg-gray-100 p-3 text-sm">{errorMsg}</p>
      )}

      {/* Tombol Catat Ronde / Form 3 Langkah */}
      {!showForm ? (
        <button
          type="button"
          onClick={() => {
            setFeedback('');
            setErrorMsg('');
            setConfirmClose(false);
            setShowForm(true);
          }}
          className="w-full border border-black bg-black px-4 py-4 text-lg font-bold text-white hover:bg-gray-800"
        >
          + Catat Ronde #{roundCount + 1}
        </button>
      ) : (
        <RoundForm
          ruleSet={session.ruleSet}
          playerNames={playerNames}
          nextRoundNumber={roundCount + 1}
          onSave={handleSaveRound}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Riwayat Ronde & Undo */}
      <div className="space-y-3 border-t border-gray-300 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Riwayat Ronde</h2>

          {latestRound && (
            confirmUndo ? (
              <div className="flex items-center gap-2">
                <span className="text-xs">Batalkan Ronde #{latestRound.roundNumber}?</span>
                <button
                  type="button"
                  disabled={undoBusy}
                  onClick={handleConfirmUndo}
                  className="border border-black bg-black px-3 py-1 text-xs text-white"
                >
                  Ya, Undo
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmUndo(false)}
                  className="border border-gray-400 px-3 py-1 text-xs"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmUndo(true)}
                className="border border-gray-400 px-3 py-1.5 text-xs hover:bg-gray-100"
              >
                Undo Ronde Terakhir
              </button>
            )
          )}
        </div>

        {roundsLoading ? (
          <p className="text-sm text-gray-600">Memuat riwayat...</p>
        ) : rounds.length === 0 ? (
          <p className="border border-gray-300 p-4 text-center text-sm text-gray-600">
            Belum ada ronde tercatat.
          </p>
        ) : (
          <div className="space-y-2">
            {rounds.map((round) => (
              <div key={round.id} className="space-y-1 border border-gray-300 p-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-bold">Ronde #{round.roundNumber}</span>
                  <span className="text-gray-700">{describeRound(round)}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-gray-700">
                  {playerNames.map((name, idx) => (
                    <span key={`${round.id}-${idx}`}>
                      {name} {formatSignedPoints(round.deltas?.[idx] ?? 0)}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Akhiri Sesi & Simpan XP */}
      <div className="space-y-3 border-t border-gray-300 pt-4">
        {!confirmClose ? (
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setConfirmClose(true);
            }}
            className="w-full border border-black bg-white px-4 py-3 text-base font-bold text-black hover:bg-gray-100"
          >
            Akhiri Sesi &amp; Masuk Leaderboard (+{projectedXp} XP)
          </button>
        ) : (
          <div className="space-y-3 border-2 border-black bg-gray-50 p-4">
            <p className="text-sm font-bold">
              Akhiri sesi di {session.tableName}?
            </p>
            <p className="text-xs text-gray-700">
              Kode sesi <strong>{session.code}</strong> akan langsung ditutup. Masing-masing pemain otomatis mendapat <strong>+{XP_RULES.SESSION_COMPLETED} XP</strong> (sesi) + <strong>+{roundCount * XP_RULES.PER_ROUND} XP</strong> ({roundCount} ronde) = <strong>+{projectedXp} XP</strong>. Tidak ada bonus juara.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={closeBusy}
                onClick={handleConfirmClose}
                className="border border-black bg-black px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {closeBusy ? 'Menyimpan...' : 'Ya, Akhiri Sesi'}
              </button>
              <button
                type="button"
                disabled={closeBusy}
                onClick={() => setConfirmClose(false)}
                className="border border-gray-400 bg-white px-4 py-2 text-sm"
              >
                Batal
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
