export const HK_BASE_TABLE = Object.freeze({
  0: 1,
  1: 2,
  2: 4,
  3: 8,
  4: 16,
  5: 24,
  6: 32,
  7: 48,
  8: 64,
  9: 96,
  10: 128,
  11: 192,
  12: 256,
  13: 384,
});

export const HK_QUICK_FANS = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8, 10]);
export const MCR_QUICK_FANS = Object.freeze([0, 8, 12, 16, 24, 32, 48, 64, 88]);

export function getDefaultFan(ruleSet) {
  return ruleSet === 'MCR' ? 8 : 0;
}

export function getMaxFan(ruleSet) {
  return ruleSet === 'MCR' ? 120 : 13;
}

export function getQuickFans(ruleSet) {
  return ruleSet === 'MCR' ? MCR_QUICK_FANS : HK_QUICK_FANS;
}

export function calculateRoundDeltas({ ruleSet, type, winnerIndex, discarderIndex, fan }) {
  const deltas = [0, 0, 0, 0];

  if (type === 'draw') {
    return deltas;
  }

  if (winnerIndex < 0 || winnerIndex > 3) {
    return deltas;
  }

  const safeFan = Math.max(0, Math.min(getMaxFan(ruleSet), Math.trunc(Number(fan) || 0)));

  if (ruleSet === 'MCR') {
    const base = 8;
    const winnerPayment = base + safeFan;

    if (type === 'zimo') {
      for (let i = 0; i < 4; i += 1) {
        if (i === winnerIndex) {
          deltas[i] = winnerPayment * 3;
        } else {
          deltas[i] = -winnerPayment;
        }
      }
      return deltas;
    }

    if (type === 'ron' && discarderIndex >= 0 && discarderIndex <= 3 && discarderIndex !== winnerIndex) {
      for (let i = 0; i < 4; i += 1) {
        if (i === winnerIndex) {
          deltas[i] = winnerPayment + base * 2;
        } else if (i === discarderIndex) {
          deltas[i] = -winnerPayment;
        } else {
          deltas[i] = -base;
        }
      }
      return deltas;
    }

    return [0, 0, 0, 0];
  }

  // HK Old Style (Full Shooter)
  const hkUnit = HK_BASE_TABLE[Math.min(13, safeFan)] ?? 1;

  if (type === 'zimo') {
    for (let i = 0; i < 4; i += 1) {
      if (i === winnerIndex) {
        deltas[i] = hkUnit * 3;
      } else {
        deltas[i] = -hkUnit;
      }
    }
    return deltas;
  }

  if (type === 'ron' && discarderIndex >= 0 && discarderIndex <= 3 && discarderIndex !== winnerIndex) {
    const fullPayment = hkUnit * 2;
    deltas[winnerIndex] = fullPayment;
    deltas[discarderIndex] = -fullPayment;
    return deltas;
  }

  return [0, 0, 0, 0];
}

export function formatSignedPoints(value) {
  const num = Number(value) || 0;
  return num > 0 ? `+${num}` : String(num);
}
