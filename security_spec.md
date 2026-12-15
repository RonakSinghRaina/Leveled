# Security Specification — Leveled

## 1. Data Invariants

1. **Public Read, Verified-Owner Write**: Anyone (including unauthenticated visitors) may read `/games/{gameId}` and `/settings/featured`. No other Firestore collection or document is readable or writable (global catch-all deny).
2. **Verified UID Ownership Gate**: Only an authenticated Google user with `request.auth.token.email_verified == true` may create documents, and `incoming().ownerId` must strictly equal `request.auth.uid`. Only the document's `ownerId` (`existing().ownerId == request.auth.uid`) may update or delete it.
3. **Zero Privilege Escalation**: No hardcoded personal email is embedded in source code or rules, and users cannot reassign `ownerId` or modify another user's entries.
4. **Schema & Boundary Integrity**: Every write must satisfy `isValidGame(incoming(), gameId)` or `isValidSiteSettings(incoming())` with strict key allowlists (`hasAll`/`hasOnly`), `.size()` bounds on every string and array, valid enums, rating bounds (`0..10`), and timestamp type checks.
5. **Immutable Identity & Creation Time**: `id`, `ownerId`, and `createdAt` can never be mutated on update; `id` must match `{gameId}` path parameter and pass `isValidId()`.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Operation | Malicious Condition | Expected Result |
|---|---------------|------------------|---------------------|-----------------|
| 1 | Anonymous Create | `create /games/hack-1` | `auth == null` | `PERMISSION_DENIED` |
| 2 | Cross-User Update | `update /games/user-a-game` | Verified `userB` attempts to edit `userA`'s entry | `PERMISSION_DENIED` |
| 3 | Unverified Email Create | `create /games/hack-3` | `auth != null, email_verified == false` | `PERMISSION_DENIED` |
| 4 | Anonymous Delete | `delete /games/rdr2` | `auth == null` | `PERMISSION_DENIED` |
| 5 | Shadow / Ghost Field Injection | `create /games/shadow` | Verified user + extra field `isAdmin: true` | `PERMISSION_DENIED` |
| 6 | Path ID Poisoning | `create /games/bad..id` | Invalid characters or `> 128` chars in `{gameId}` | `PERMISSION_DENIED` |
| 7 | Oversized String DoW Attack | `create /games/huge` | `overallThoughts` length `> 4000` | `PERMISSION_DENIED` |
| 8 | Unbounded Array Injection | `create /games/arrays` | `genres` array with 11 items (`> 10`) or `screenshots` with 6 items (`> 5`) | `PERMISSION_DENIED` |
| 9 | Out-of-Range Rating | `create /games/bad-score` | `rating: 11` or `rating: -1` | `PERMISSION_DENIED` |
| 10 | Owner UID Spoofing | `create /games/spoof-uid` | `ownerId` set to another user's UID instead of `request.auth.uid` | `PERMISSION_DENIED` |
| 11 | Immutable Field Tampering | `update /games/rdr2` | Owner modifies `id`, `ownerId`, or `createdAt` | `PERMISSION_DENIED` |
| 12 | Arbitrary Collection Write | `create /users/evil` or `create /settings/other` | Unauthorized collection or non-`featured` settings doc | `PERMISSION_DENIED` |
