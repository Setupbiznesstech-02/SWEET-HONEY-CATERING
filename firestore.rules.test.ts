/**
 * Firestore Security Rules Verification Specification (Dirty Dozen Suite)
 * Validates all 12 adversarial payloads against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile write',
    operation: 'create',
    path: '/users/attacker_1',
    auth: null,
    payload: { uid: 'attacker_1', displayName: 'Anon', role: 'customer' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-assigned admin role on registration',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'guest@example.com', email_verified: true },
    payload: { uid: 'user_1', displayName: 'Mallory', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified admin email spoof attempt',
    operation: 'list',
    path: '/orders',
    auth: { uid: 'spoof_1', email: 'segebobo2002@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection on profile create',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email: 'guest@example.com', email_verified: true },
    payload: { uid: 'user_1', displayName: 'Guest', role: 'customer', isVip: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-user PII read on private subcollection',
    operation: 'get',
    path: '/users/user_a/private/info',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Cross-user order impersonation on create',
    operation: 'create',
    path: '/orders/ord_hijack',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_b', orderNumber: 'SHC-2026-1111' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Status shortcutting to Delivered on create',
    operation: 'create',
    path: '/orders/ord_fast',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_a', status: 'Delivered', adminDecision: 'accepted' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Forged client timestamp instead of request.time',
    operation: 'create',
    path: '/orders/ord_time',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Document ID poisoning (invalid characters / >128 chars)',
    operation: 'create',
    path: `/orders/${'a'.repeat(150)}`,
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_a' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unbounded items array (>40 items)',
    operation: 'create',
    path: '/orders/ord_huge',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { userId: 'user_a', items: new Array(41).fill({ menuItemId: 'x' }) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Customer attempting to update order status or total',
    operation: 'update',
    path: '/orders/ord_1',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { status: 'Order Confirmed', total: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket list query without userId ownership filter',
    operation: 'list',
    path: '/orders',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
