export const BOOTSTRAPPED_ADMIN_EMAIL = 'abthalakbar@gmail.com';

export const XP_RULES = Object.freeze({
  SESSION_COMPLETED: 10,
  PER_ROUND: 1,
});

export const LIMITS = Object.freeze({
  TABLE_NAME_MAX: 50,
  SESSION_CODE_MIN: 4,
  SESSION_CODE_MAX: 12,
  PLAYER_NAME_MAX: 50,
  CONTACT_VALUE_MIN: 3,
  CONTACT_VALUE_MAX: 120,
  MASKED_CONTACT_MAX: 64,
  PLAYERS_PER_TABLE: 4,
});

export function calculateXp(totalSessions, totalRounds) {
  return totalSessions * XP_RULES.SESSION_COMPLETED + totalRounds * XP_RULES.PER_ROUND;
}
