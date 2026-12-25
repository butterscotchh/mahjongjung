import React, { useMemo, useState } from 'react';
import {
  calculateRoundDeltas,
  formatSignedPoints,
  getDefaultFan,
  getMaxFan,
  getQuickFans,
} from '../../utils/scoring.js';

export default function RoundForm({ ruleSet, playerNames, nextRoundNumber, onSave, onCancel }) {
  const defaultFan = getDefaultFan(ruleSet);
  const maxFan = getMaxFan(ruleSet);
  const quickFans = getQuickFans(ruleSet);

  const [mode, setMode] = useState('win'); // 'win' | 'draw'
  const [winnerIndex, setWinnerIndex] = useState(-1);
  const [winType, setWinType] = useState('zimo'); // 'zimo' | 'ron'
  const [discarderIndex, setDiscarderIndex] = useState(-1);
  const [fan, setFan] = useState(defaultFan);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const resolvedType = mode === 'draw' ? 'draw' : winType;

  const isReady =
    mode === 'draw' ||
    (winnerIndex >= 0 &&
      (winType === 'zimo' || (winType === 'ron' && discarderIndex >= 0 && discarderIndex !== winnerIndex)));

  const previewDeltas = useMemo(() => {
    if (!isReady) return [0, 0, 0, 0];
    return calculateRoundDeltas({
      ruleSet,
      type: resolvedType,
      winnerIndex: mode === 'draw' ? -1 : winnerIndex,
      discarderIndex: mode === 'draw' || winType === 'zimo' ? -1 : discarderIndex,
      fan,
    });
  }, [isReady, ruleSet, resolvedType, mode, winnerIndex, winType, discarderIndex, fan]);

  function handleSelectWinner(idx) {
    setMode('win');
    setWinnerIndex(idx);
    if (discarderIndex === idx) {
      setDiscarderIndex(-1);
    }
    setErrorMsg('');
  }

  function handleSelectDraw() {
    setMode('draw');
    setWinnerIndex(-1);
    setDiscarderIndex(-1);
    setErrorMsg('');
  }

  function adjustFan(delta) {
    setFan((prev) => Math.max(0, Math.min(maxFan, prev + delta)));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg('');

    if (!isReady) {
      setErrorMsg('Lengkapi pilihan pemenang dan pemain yang membuang.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        type: resolvedType,
        winnerIndex: mode === 'draw' ? -1 : winnerIndex,
        discarderIndex: mode === 'draw' || winType === 'zimo' ? -1 : discarderIndex,
        fan: mode === 'draw' ? 0 : fan,
        deltas: previewDeltas,
      });
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal menyimpan ronde.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 border-2 border-black bg-white p-4">
      <div className="flex items-center justify-between border-b border-gray-300 pb-2">
        <h2 className="text-lg font-bold">Catat Ronde #{nextRoundNumber}</h2>
        <button
          type="button"
          onClick={onCancel}
          className="border border-gray-400 px-3 py-1 text-xs hover:bg-gray-100"
        >
          Tutup
        </button>
      </div>

      {/* Langkah 1 */}
      <div className="space-y-2">
        <p className="text-sm font-bold">1. Siapa yang menang?</p>
        <div className="grid grid-cols-2 gap-2">
          {playerNames.map((name, idx) => {
            const selected = mode === 'win' && winnerIndex === idx;
            return (
              <button
                key={`${name}-${idx}`}
                type="button"
                onClick={() => handleSelectWinner(idx)}
                className={
                  selected
                    ? 'border-2 border-black bg-black px-3 py-4 text-base font-bold text-white'
                    : 'border border-gray-400 bg-white px-3 py-4 text-base font-medium text-black hover:bg-gray-50'
                }
              >
                {name}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={handleSelectDraw}
          className={
            mode === 'draw'
              ? 'w-full border-2 border-black bg-black px-3 py-3 text-base font-bold text-white'
              : 'w-full border border-gray-400 bg-white px-3 py-3 text-base font-medium text-black hover:bg-gray-50'
          }
        >
          Seri / Draw (0 poin)
        </button>
      </div>

      {/* Langkah 2 */}
      {mode === 'win' && winnerIndex >= 0 && (
        <div className="space-y-3 border-t border-gray-200 pt-4">
          <p className="text-sm font-bold">2. Menang lewat apa?</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setWinType('zimo');
                setDiscarderIndex(-1);
              }}
              className={
                winType === 'zimo'
                  ? 'border-2 border-black bg-black px-3 py-3 text-sm font-bold text-white'
                  : 'border border-gray-400 bg-white px-3 py-3 text-sm font-medium text-black hover:bg-gray-50'
              }
            >
              Ambil Sendiri (Zimo)
            </button>
            <button
              type="button"
              onClick={() => setWinType('ron')}
              className={
                winType === 'ron'
                  ? 'border-2 border-black bg-black px-3 py-3 text-sm font-bold text-white'
                  : 'border border-gray-400 bg-white px-3 py-3 text-sm font-medium text-black hover:bg-gray-50'
              }
            >
              Buangan Pemain (Ron)
            </button>
          </div>

          {winType === 'ron' && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Siapa yang membuang?</p>
              <div className="grid grid-cols-3 gap-2">
                {playerNames.map((name, idx) => {
                  if (idx === winnerIndex) return null;
                  const selected = discarderIndex === idx;
                  return (
                    <button
                      key={`discard-${name}-${idx}`}
                      type="button"
                      onClick={() => setDiscarderIndex(idx)}
                      className={
                        selected
                          ? 'border-2 border-black bg-black px-2 py-3 text-sm font-bold text-white'
                          : 'border border-gray-400 bg-white px-2 py-3 text-sm font-medium text-black hover:bg-gray-50'
                      }
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Langkah 3 */}
      {mode === 'win' && winnerIndex >= 0 && (
        <div className="space-y-3 border-t border-gray-200 pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold">3. Fan / Poin ({ruleSet})</p>
            <span className="text-xs text-gray-600">
              {ruleSet === 'MCR' ? 'Standar 8 (0 = santai)' : '0 = Chicken Hand'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => adjustFan(-1)}
              className="border border-gray-400 px-5 py-3 text-xl font-bold hover:bg-gray-100"
            >
              -
            </button>
            <div className="flex-1 border border-gray-300 py-2 text-center font-mono text-3xl font-bold">
              {fan}
            </div>
            <button
              type="button"
              onClick={() => adjustFan(1)}
              className="border border-gray-400 px-5 py-3 text-xl font-bold hover:bg-gray-100"
            >
              +
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {quickFans.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setFan(val)}
                className={
                  fan === val
                    ? 'border border-black bg-black px-3 py-2 text-sm font-bold text-white'
                    : 'border border-gray-400 bg-white px-3 py-2 text-sm text-black hover:bg-gray-100'
                }
              >
                {val}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Preview perubahan poin */}
      {isReady && (
        <div className="space-y-2 border border-gray-300 bg-gray-50 p-3">
          <p className="text-xs font-semibold uppercase text-gray-700">
            Preview Perubahan Poin
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {playerNames.map((name, idx) => (
              <div key={`prev-${name}-${idx}`} className="flex justify-between border-b border-gray-200 pb-1">
                <span>{name}</span>
                <span className="font-mono font-bold">
                  {formatSignedPoints(previewDeltas[idx])}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="border border-gray-500 bg-gray-100 p-3 text-sm text-black">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={!isReady || saving}
        className="w-full border border-black bg-black px-4 py-4 text-lg font-bold text-white hover:bg-gray-800 disabled:opacity-40"
      >
        {saving ? 'Menyimpan...' : 'Simpan Ronde'}
      </button>
    </form>
  );
}
