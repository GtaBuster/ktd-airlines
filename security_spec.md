# KTD AIRLINES Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every document path not explicitly matched is denied read and write.
2. **PII Isolation**: `/users/{userId}` stores email and points balance; only the owner (`request.auth.uid == userId && email_verified == true`) or verified admin can read or write.
3. **Subcollection Master Gate**: Tickets, hotel reservations, and coupons under `/users/{userId}/*` require parent ownership (`request.auth.uid == userId`) AND matching `ownerId == request.auth.uid` AND existence of parent `/users/{userId}` on create.
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` can never be changed after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Privilege Escalation Guard**: Clients cannot write to `/admins/{userId}` or alter `status` on `/users/{userId}`.
6. **Terminal State Locking**: Once a ticket or hotel reservation reaches `status == 'cancelled'`, non-admin users cannot revert it to `'active'`.
7. **Support Request Isolation**: Only the owner (`resource.data.ownerId == request.auth.uid`) or verified admin can read or list support requests.
8. **Public Reviews Integrity**: Reviews are publicly readable, but only verified authenticated users can create reviews matching their own `ownerId`.

## 2. Dirty Dozen Malicious Payloads (All must be DENIED)
1. **Cross-user profile read**: User B attempts `get /users/userA`.
2. **Unverified admin email spoof**: User with `email: arifmorgan5500@gmail.com` and `email_verified: false` tries to list `/supportRequests`.
3. **Self-assigned admin document**: User A attempts `setDoc /admins/userA { role: 'super' }`.
4. **Shadow field injection on user create**: User A creates `/users/userA` with extra field `isAdmin: true`.
5. **Owner spoofing on ticket create**: User A creates `/users/userA/tickets/t1` with `ownerId: 'userB'`.
6. **Poisoned ID string**: User A creates ticket with doc ID containing spaces or > 128 chars.
7. **Invalid enum on cabinClass**: Ticket created with `cabinClass: 'FIRST_CLASS_FAKE'`.
8. **Negative total price**: Ticket or hotel reservation with `total: -500`.
9. **Client-forged timestamp**: Ticket created with `createdAt: '2020-01-01'` instead of `request.time`.
10. **Status reversion after cancel**: User A updates cancelled ticket back to `status: 'active'`.
11. **Unscoped support request list**: User A lists `/supportRequests` without `where('ownerId', '==', uid)`.
12. **Out-of-range rating**: Review created with `rating: 99` or `comment` > 500 chars.
