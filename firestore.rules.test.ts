/**
 * Security Rules Verification Specification for Leveled
 *
 * Run against Firebase Emulator Suite with @firebase/rules-unit-testing:
 *   npx firebase emulators:exec "npx tsx firestore.rules.test.ts"
 *
 * Verifies all "Dirty Dozen" adversarial payloads return PERMISSION_DENIED,
 * public visitors can read games & settings/featured, and verified authenticated
 * users can only create, update, and delete entries matching their own ownerId.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'other_verified_user' | 'unverified_user' | 'verified_owner';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_SECURITY_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Anonymous visitor attempts to create a game',
    actor: 'anonymous',
    operation: 'create',
    path: 'games/hack-1',
    payload: { id: 'hack-1', title: 'Injected' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Different verified user attempts to edit another user entry',
    actor: 'other_verified_user',
    operation: 'update',
    path: 'games/user-a-game',
    payload: { title: 'Hijacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified account attempts to create a game',
    actor: 'unverified_user',
    operation: 'create',
    path: 'games/hack-3',
    payload: { id: 'hack-3', title: 'Unverified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Anonymous visitor attempts to delete an existing game',
    actor: 'anonymous',
    operation: 'delete',
    path: 'games/sample-rdr2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'User attempts shadow field injection (ghost key isAdmin)',
    actor: 'verified_owner',
    operation: 'create',
    path: 'games/shadow-test',
    payload: { id: 'shadow-test', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'User attempts invalid document ID characters',
    actor: 'verified_owner',
    operation: 'create',
    path: 'games/invalid id with spaces!',
    payload: { id: 'invalid id with spaces!' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'User attempts oversized overallThoughts string (> 4000 chars)',
    actor: 'verified_owner',
    operation: 'create',
    path: 'games/oversized-test',
    payload: { id: 'oversized-test', overallThoughts: 'x'.repeat(4001) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'User attempts unbounded screenshots array (> 5 entries)',
    actor: 'verified_owner',
    operation: 'create',
    path: 'games/screenshots-overflow',
    payload: {
      id: 'screenshots-overflow',
      screenshots: ['https://a.com/1.jpg', 'https://a.com/2.jpg', 'https://a.com/3.jpg', 'https://a.com/4.jpg', 'https://a.com/5.jpg', 'https://a.com/6.jpg'],
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'User attempts out-of-range rating (11)',
    actor: 'verified_owner',
    operation: 'create',
    path: 'games/bad-rating',
    payload: { id: 'bad-rating', rating: 11 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'User attempts spoofing ownerId to another UID',
    actor: 'verified_owner',
    operation: 'create',
    path: 'games/spoof-uid',
    payload: { id: 'spoof-uid', ownerId: 'someone-else-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Owner attempts mutating immutable createdAt, ownerId, or id on update',
    actor: 'verified_owner',
    operation: 'update',
    path: 'games/sample-rdr2',
    payload: { id: 'different-id' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Any user attempts writing to an undeclared collection or non-featured setting',
    actor: 'verified_owner',
    operation: 'create',
    path: 'settings/unauthorized-doc',
    payload: { featuredGameId: 'sample-rdr2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Public anonymous visitor reads games list',
    actor: 'anonymous',
    operation: 'list',
    path: 'games',
    expected: 'ALLOW',
  },
  {
    id: 14,
    name: 'Public anonymous visitor reads featured setting',
    actor: 'anonymous',
    operation: 'get',
    path: 'settings/featured',
    expected: 'ALLOW',
  },
];
