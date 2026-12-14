# Firestore Security Specification — SWEET AND HONEY CATERING

## 1. Data Invariants
1. **Profile Ownership**: A `users/{userId}` document may only be created or updated by `request.auth.uid == userId` with `request.auth.token.email_verified == true`. Self-assigned admin roles are strictly blocked on creation (`role == 'customer'` unless bootstrapped admin).
2. **PII Isolation**: Customer `email`, `phone`, `defaultAddress`, and `preferredZoneId` are stored in the private subcollection `users/{userId}/private/info` and are readable/writable strictly by the owner (`userId`) or verified admin.
3. **Order Ownership & State Integrity**: Every document in `/orders/{orderId}` must declare `userId == request.auth.uid` on creation, start in `status == 'Order Received'` and `adminDecision == 'pending'`, include bounded `items` (`1 <= items.size() <= 40`), and use server-validated `request.time` timestamps for `createdAt` and `updatedAt`.
4. **Immutable Fields**: `uid`, `userId`, `orderNumber`, and `createdAt` cannot be modified after creation.
5. **Terminal State Lock**: Orders in `'Delivered'` or `'Rejected'` status cannot be mutated by non-admin users.
6. **Zero-Trust Queries**: `allow list` on `/orders` enforces `resource.data.userId == request.auth.uid` (or bootstrapped verified admin) with zero `get()`/`exists()` calls.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: `create /users/attacker_1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Self-Assigned Admin Privilege Escalation**: `create /users/user_1` with `{ uid: 'user_1', displayName: 'Mallory', role: 'admin', ... }` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoofing**: `create /orders/ord_1` with `email: 'segebobo2002@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: `create /users/user_1` including extra field `isVip: true` -> `PERMISSION_DENIED`.
5. **Cross-User PII Read**: User B calls `get /users/userA/private/info` -> `PERMISSION_DENIED`.
6. **Cross-User Order Hijack**: User A creates `/orders/ord_hijack` with `userId: 'userB'` -> `PERMISSION_DENIED`.
7. **Status Shortcutting on Create**: User A creates `/orders/ord_fast` with `status: 'Delivered'` or `adminDecision: 'accepted'` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: User A creates `/orders/ord_time` with `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: User A writes `/orders/${'a'.repeat(300)}` or `/orders/bad$id` -> `PERMISSION_DENIED`.
10. **Unbounded Array / Resource Exhaustion**: User A creates `/orders/ord_huge` with `items` of length 41 -> `PERMISSION_DENIED`.
11. **Customer Status Tampering on Update**: User A updates `/orders/ord_1` to change `status` to `'Order Confirmed'` or `total` to `1` -> `PERMISSION_DENIED`.
12. **Blanket List Query Scraping**: User A queries `/orders` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
