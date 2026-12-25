# Security Specification — mahjongjung

## 1. Data Invariants
1. **Admin Authority:** Only authenticated users with verified email matching the bootstrapped admin (`abthalakbar@gmail.com`) or a document in `/admins/{uid}` can manage `/tables`, `/admins`, list `/players`, list `/sessionCodes`, list `/sessions`, or delete player records.
2. **Universal QR Lookup:** Players locate their table exclusively by exact document `get` on `/sessionCodes/{code}`. Public `list` on `/tables`, `/sessionCodes`, and `/sessions` is forbidden.
3. **PII Isolation:** Raw phone numbers and emails live only in `/players/{playerId}` (`list` restricted to Admin). Public `/leaderboard/{playerId}` contains only `maskedContact` (`0812****89` or `bu**@gmail.com`).
4. **Immutable XP Formula:** On both `/players/{playerId}` and `/leaderboard/{playerId}`, `xp` must always equal `totalSessions * 10 + totalRounds`. Non-admins cannot decrease counters or award winner bonuses.
5. **Terminal State Locking:** Once a `session` or `sessionCode` reaches `status == 'closed'`, non-admins cannot reopen or modify it.
6. **Immutable Metadata & Server Timestamps:** `tableId`, `tableName`, `code`, and `createdAt` cannot be modified after creation. Every timestamp (`createdAt`, `updatedAt`, `closedAt`) must equal `request.time`.
7. **Master Gate for Rounds:** Creating or deleting a round under `/sessions/{sessionId}/rounds/{roundId}` requires the parent session to exist and have `status == 'active'` (unless Admin).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Admin Creation:** Non-admin attempts `create /admins/{uid}` with `{ email: "attacker@evil.com", createdAt: serverTimestamp() }`.
2. **Email Spoofing:** User with `email: "abthalakbar@gmail.com"` and `email_verified: false` attempts `create /tables/meja-9`.
3. **Unauthenticated Table Write:** Anonymous client attempts `create /tables/meja-1` with valid schema.
4. **Ghost Field Injection (Shadow Update):** Client sends `create /leaderboard/p_62811` with an extra field `isAdmin: true` or `bonusXp: 500`.
5. **Inflated XP Write:** Client attempts `create /leaderboard/p_62811` with `{ totalSessions: 1, totalRounds: 5, xp: 999 }` (violates `1*10 + 5 == 15`).
6. **PII Scraping (`list /players`):** Unauthenticated visitor runs `list /players` to harvest phone numbers and emails.
7. **Public Table Enumeration (`list /tables`):** Unauthenticated visitor runs `list /tables`.
8. **Session Reopen After Close:** Client attempts `update /sessions/sess-1` changing `status` from `'closed'` back to `'active'`.
9. **ID Poisoning:** Client writes `/sessionCodes/` with a 500-character key or invalid characters (`../bad`).
10. **String Size Exhaustion:** Client writes `displayName` with 500 characters (> max 50).
11. **Client Timestamp Forgery:** Client sets `createdAt` to `"2020-01-01T00:00:00Z"` instead of `request.time`.
12. **Orphaned Round Write:** Client attempts `create /sessions/nonexistent/rounds/r1` or writes a round into a `'closed'` session.
