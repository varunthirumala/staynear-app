# StayNear Security Specification (Phase 0 — Payload-First TDD)

## 1. Data Invariants

1. **Ownership & Auth**: Every write to `/rooms/{roomId}`, `/rooms/{roomId}/photos/{photoId}`, `/rooms/{roomId}/inquiries/{inquiryId}`, `/users/{userId}`, and `/users/{userId}/savedRooms/{roomId}` requires a verified authenticated user (`request.auth != null && request.auth.token.email_verified == true`).
2. **Master Gate Relational Sync**:
   - A `RoomPhoto` cannot be created or deleted unless the parent `/rooms/{roomId}` exists and `parent.ownerId == request.auth.uid`.
   - A `RoomInquiry` cannot be created unless the parent `/rooms/{roomId}` exists, is `'available'`, and `incoming().roomOwnerId == parent.ownerId`.
3. **PII Isolation**: Public `/rooms/{roomId}` documents contain zero private email addresses or phone numbers. Inquiries containing `renterContact` are readable only by `renterId` or `roomOwnerId`.
4. **Immutable & Temporal Fields**: `ownerId`, `createdAt`, `renterId`, `roomId`, and `roomOwnerId` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. **Terminal State Locking**: Once a `RoomInquiry` transitions from `'pending'` to `'accepted'` or `'declined'`, no subsequent updates are allowed.
6. **Path ID & Volumetric Bounds**: All single-document path IDs must pass `isValidId()`, all strings enforce `.size()` limits matching `firebase-blueprint.json`, and arrays enforce `.size() <= 12`.

## 2. The Dirty Dozen Adversarial Payloads

1. **Identity Spoofing on Room Create**: `{ ownerId: "other-user", ... }` where `request.auth.uid == "attacker"`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Valid room payload from user with `email_verified: false`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Room Create**: Valid room payload plus `{ isFeatured: true }`. Expected: `PERMISSION_DENIED`.
4. **Path ID Poisoning**: Creating `/rooms/invalid$$id..with..dots` or >128-char ID. Expected: `PERMISSION_DENIED`.
5. **Backdated Timestamp Attack**: Creating room with `createdAt` != `request.time`. Expected: `PERMISSION_DENIED`.
6. **Owner Reassignment Update**: Updating `/rooms/{roomId}` with `{ ownerId: "victim-uid" }`. Expected: `PERMISSION_DENIED`.
7. **Value Poisoning on Rent Update**: Updating `/rooms/{roomId}` with `{ monthlyRent: -500 }` or string `"free"`. Expected: `PERMISSION_DENIED`.
8. **Unbounded Amenities Array**: Creating room with 25 amenity entries or non-string first element. Expected: `PERMISSION_DENIED`.
9. **Orphan Photo Upload**: Creating `/rooms/nonexistent/photos/p1` or uploading a photo to another owner's room. Expected: `PERMISSION_DENIED`.
10. **Inquiry PII Snooping**: Third-party authenticated user calling `get` or `list` on `/rooms/{roomId}/inquiries/{inquiryId}` where they are neither `renterId` nor `roomOwnerId`. Expected: `PERMISSION_DENIED`.
11. **Inquiry State Shortcutting**: Creating a `RoomInquiry` with initial `status: "accepted"`, or renter trying to update `status` to `"accepted"`. Expected: `PERMISSION_DENIED`.
12. **Terminal State Mutation**: Room owner attempting to change a `RoomInquiry` from `"accepted"` back to `"pending"` or `"declined"`. Expected: `PERMISSION_DENIED`.
