import React, { useEffect, useState } from 'react';
import {
  recordRound,
  subscribeRounds,
  undoLastRound,
} from '../../../../server/services/roundsService.js';
import { formatSignedPoints } from '../../utils/scoring.js';
import RoundForm from './RoundForm.jsx';

export default function ScoreBoard({ session, onSessionSync }) {
  const [rounds, setRounds] = useState([]);
  const [roundsLoading, setRoundsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const playerNames = Array.isArray(session.playerNames) ? session.playerNames : [];
  const scores = Array.isArray(session.scores) ? session.scores : [0, 0, 0, 0];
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
            Kode: {session.code} · Total Ronde: {session.roundCount || 0}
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
            setShowForm(true);
          }}
          className="w-full border border-black bg-black px-4 py-4 text-lg font-bold text-white hover:bg-gray-800"
        >
          + Catat Ronde #{(session.roundCount || 0) + 1}
        </button>
      ) : (
        <RoundForm
          ruleSet={session.ruleSet}
          playerNames={playerNames}
          nextRoundNumber={(session.roundCount || 0) + 1}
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

      <p className="border border-gray-300 bg-gray-50 p-3 text-xs text-gray-600">
        Tombol &ldquo;Akhiri Sesi &amp; Masuk Leaderboard (+XP)&rdquo; akan ditambahkan di Checkpoint 6.
      </p>
    </section>
  );
}
