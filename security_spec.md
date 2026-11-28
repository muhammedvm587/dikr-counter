# Sakinah Tasbih — Firestore Security Specification (Phase 0)

## 1. Data Invariants & Relationship Mapping
- **Master Source of Truth**: `/users/{userId}` is the root profile owned exclusively by the verified Firebase user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
- **Master Gate**: Every document in `/users/{userId}/dhikrs/{dhikrId}` and `/users/{userId}/dailyHistory/{dateKey}` belongs to `/users/{userId}`. Single-document operations verify parent existence (`exists(/databases/$(database)/documents/users/$(userId))`) and owner UID equality (`get(...).data.uid == request.auth.uid`).
- **List Query Enforcement**: Collection `list` queries on `dhikrs` and `dailyHistory` strictly verify `isVerifiedOwner(userId) && resource.data.ownerId == request.auth.uid` without `get()`/`exists()` calls.
- **PII Isolation**: No email, phone number, or physical address is stored in Firestore documents. Reads are strictly restricted to the verified owner.
- **Temporal & Identity Immutability**: `uid`, `ownerId`, `date`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must strictly equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (All MUST fail with PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading or creating `/users/userA` without `request.auth`.
2. **Unverified Email Write**: Creating `/users/userA` when `request.auth.token.email_verified == false`.
3. **Cross-User Profile Access**: Authenticated `userB` reading or writing `/users/userA`.
4. **Identity Spoofing on Create**: `userA` creating `/users/userA/dhikrs/d1` with `ownerId: "userB"`.
5. **Shadow / Ghost Field Injection**: Creating or updating `/users/userA` with an extra unlisted key `{ isAdmin: true }`.
6. **ID Poisoning**: Creating `/users/userA/dhikrs/<200-char-junk-id>` or `/users/userA/dailyHistory/not-a-date`.
7. **Orphan Subcollection Write**: Creating `/users/userA/dhikrs/d1` when parent `/users/userA` does not exist.
8. **Immutable Field Tampering**: Updating `createdAt` or `ownerId` on an existing `Dhikr` or `DailyHistory` doc.
9. **Client Timestamp Forgery**: Creating or updating any document with a client-supplied `updatedAt != request.time`.
10. **Value / Type Poisoning on Allowlisted Key**: Updating `Dhikr.title` to a 500-character string or non-string boolean.
11. **Unbounded Array Resource Exhaustion**: Writing `Dhikr.aliases` with 25 items (> max 20) or non-string first element.
12. **Blanket Collection Enumeration**: Calling `list` on `/users` (forbidden) or listing `/users/userA/dhikrs` as `userB`.
