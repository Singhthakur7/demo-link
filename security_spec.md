# Security Specification — Petal & Crumb Gifting E-Commerce

## 1. Data Invariants
1. **Admin Isolation**: Only verified users present in `/admins/{uid}` or the bootstrapped super-admin (`shriyanshsingh7581@gmail.com` with `email_verified == true`) can create, update, or delete catalog items (`products`, `categories`, `banners`, `homepageSections`, `coupons`, `deliveryZones`, `pages`, `faqs`, `brands`, `searchTrends`, `settings`) or view all customer profiles, orders, newsletter subscribers, and activity logs.
2. **PII Isolation**: `/users/{uid}`, `/users/{uid}/addresses/{addressId}`, `/users/{uid}/reminders/{reminderId}`, `/carts/{uid}`, and `/wishlists/{uid}` are strictly private to the authenticated owner (`request.auth.uid == uid`) or verified admin. No blanket signed-in reads exist.
3. **Self-Role Escalation Prevention**: Customers cannot write to `/admins/{uid}`, cannot set `status: 'suspended'` or `adminNotes` on `/users/{uid}`, and cannot forge `paymentStatus: 'Paid'` or `orderStatus: 'Delivered'` when creating an order.
4. **Order Immutability & Cancellation Gate**: Customers can only create orders with `customerUid == request.auth.uid`, `orderStatus == 'Pending'`, and non-paid initial payment status (`Pending`, `COD - Pay on Delivery`, or `Test Mode - Unverified`). Customers can only cancel their own order while it is still `Pending`, changing only `orderStatus` and `updatedAt`. Terminal states (`Delivered`, `Cancelled`, `Refunded`) are locked against customer modification.
5. **Review Integrity**: Customers cannot fabricate `verifiedPurchase: true` or `status: 'approved'` when submitting a review; new customer reviews must start as `status: 'pending'` and `featured: false` unless created by an admin.
6. **Temporal Integrity & Path Hardening**: Document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), every string has explicit `.size()` bounds, arrays have explicit `.size()` bounds, and timestamps enforce `request.time`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Admin Privilege Escalation**: Non-admin writes `{ uid: attackerUid, email: "a@b.com", role: "super_admin" }` to `/admins/{attackerUid}`.
2. **Shadow Field Injection on Profile**: Customer creates `/users/{uid}` with extra field `isAdmin: true` or `role: "admin"`.
3. **Email Spoofing Without Verification**: Unverified auth token (`email_verified: false`) with admin email attempts to write `/products/p1`.
4. **Cross-User PII Scraping**: Customer A attempts `get` on `/users/{customerB}` or `list` on `/users`.
5. **Cross-User Order Listing**: Customer A runs unconstrained `list` on `/orders` without matching `customerUid == request.auth.uid`.
6. **Client-Forged Paid Order**: Customer creates `/orders/ord1` with `paymentStatus: "Paid"` or `orderStatus: "Delivered"`.
7. **Terminal Order Tampering**: Customer updates a `Delivered` order back to `Pending`.
8. **Order Total Tampering After Creation**: Customer updates `total: 1` on their own `Pending` order.
9. **Fake Verified Approved Review**: Customer creates `/reviews/rev1` with `status: "approved"` and `verifiedPurchase: true`.
10. **ID Poisoning / Resource Exhaustion**: Writing to `/products/../../evil` or with a 200-character document ID.
11. **Value Poisoning on Whitelisted Key**: Customer updates `/users/{uid}` setting `fullName` to a 5000-character string or integer `12345`.
12. **Admin Audit Log Tampering**: Even an admin attempts to `update` or `delete` an existing `/adminActivityLogs/{logId}` entry.
