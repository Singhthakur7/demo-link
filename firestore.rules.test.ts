/**
 * Security Rules Specification & Verification Matrix for Petal & Crumb Firestore Rules.
 * Validates the "Dirty Dozen" adversarial payloads against the Eight Pillars.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'anonymous' | 'customerA' | 'customerB' | 'unverifiedAdminEmail' | 'admin';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  enforcingGate: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Admin Privilege Escalation',
    collectionPath: '/admins/attacker_uid',
    operation: 'create',
    actor: 'customerA',
    payload: { uid: 'attacker_uid', email: 'attacker@example.com', role: 'super_admin' },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'allow create: if isAdmin() on /admins/{uid}',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on User Profile',
    collectionPath: '/users/customerA',
    operation: 'create',
    actor: 'customerA',
    payload: { uid: 'customerA', fullName: 'A', email: 'a@example.com', status: 'active', isAdmin: true },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'hasOnly() allowlist inside isValidUserProfile()',
  },
  {
    id: 3,
    name: 'Email Spoofing Without Verification',
    collectionPath: '/products/prod_1',
    operation: 'create',
    actor: 'unverifiedAdminEmail',
    payload: { id: 'prod_1', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'request.auth.token.email_verified == true in isAdmin()',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    collectionPath: '/users/customerB',
    operation: 'get',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isOwner(uid) || isAdmin()',
  },
  {
    id: 5,
    name: 'Unconstrained Order List Query',
    collectionPath: '/orders',
    operation: 'list',
    actor: 'customerA',
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'resource.data.customerUid == request.auth.uid || isAdmin()',
  },
  {
    id: 6,
    name: 'Client-Forged Paid Order',
    collectionPath: '/orders/ord_forged',
    operation: 'create',
    actor: 'customerA',
    payload: { customerUid: 'customerA', paymentStatus: 'Paid', orderStatus: 'Delivered' },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'Customer create restricted to Pending orderStatus and non-Paid paymentStatus',
  },
  {
    id: 7,
    name: 'Terminal Order State Tampering',
    collectionPath: '/orders/ord_delivered',
    operation: 'update',
    actor: 'customerA',
    payload: { orderStatus: 'Cancelled' },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'existing().orderStatus == "Pending" gate on customer cancel',
  },
  {
    id: 8,
    name: 'Order Price Tampering After Creation',
    collectionPath: '/orders/ord_pending',
    operation: 'update',
    actor: 'customerA',
    payload: { total: 1 },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'affectedKeys().hasOnly(["orderStatus", "updatedAt"])',
  },
  {
    id: 9,
    name: 'Fake Verified Approved Review',
    collectionPath: '/reviews/rev_fake',
    operation: 'create',
    actor: 'customerA',
    payload: { userId: 'customerA', status: 'approved', verifiedPurchase: true, rating: 5 },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'Customer reviews require status == "pending" and featured == false',
  },
  {
    id: 10,
    name: 'Document ID Poisoning',
    collectionPath: '/products/' + 'a'.repeat(160),
    operation: 'create',
    actor: 'admin',
    payload: { id: 'a'.repeat(160) },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isValidId(productId) length <= 128 and regex check',
  },
  {
    id: 11,
    name: 'Value Poisoning on Profile Name',
    collectionPath: '/users/customerA',
    operation: 'update',
    actor: 'customerA',
    payload: { fullName: 'x'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'isValidUserProfile() string size <= 120 in update block',
  },
  {
    id: 12,
    name: 'Admin Audit Log Deletion',
    collectionPath: '/adminActivityLogs/log_1',
    operation: 'delete',
    actor: 'admin',
    expected: 'PERMISSION_DENIED',
    enforcingGate: 'allow update, delete: if false on /adminActivityLogs/{logId}',
  },
];
