# Security Specification — CheckSkin Firestore

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document under `/users/{userId}` and its subcollections (`scans`, `routineSteps`, `routineLogs`, `chatMessages`) MUST belong exclusively to the authenticated Google user (`request.auth.uid == userId`, `request.auth.token.email_verified == true`, and `data.ownerId == userId`).
2. **Guest Mode Zero-Persistence**: Guest users never authenticate against Firebase Auth and cannot read or write any Firestore path.
3. **PII Protection**: User email addresses reside exclusively inside `/users/{userId}` with strict `isOwner(userId)` read/write rules. No blanket `isSignedIn()` reads exist.
4. **Immutability & Temporal Integrity**: `ownerId` and `createdAt` are immutable after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **Bounded Sizes & Anti-Shadow Keys**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)`; every update uses `affectedKeys().hasOnly(...)`. Every string and list has explicit upper bounds to prevent Denial-of-Wallet storage exhaustion.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/uidA` -> Denied (`isSignedIn()` fails).
2. **Cross-user read** by `uidB` of `/users/uidA/scans/scan1` -> Denied (`isOwner(userId)` fails).
3. **Cross-user list** by `uidB` of `/users/uidA/scans` -> Denied (`resource.data.ownerId == request.auth.uid` fails).
4. **Unverified email write** by `uidA` with `email_verified: false` -> Denied (`isVerifiedOwner()` fails).
5. **Identity spoofing create** on `/users/uidA/scans/s1` with `ownerId: "uidB"` -> Denied (`data.ownerId == request.auth.uid` fails).
6. **Shadow field injection** on `/users/uidA` create with extra `isAdmin: true` -> Denied (`keys().hasOnly(...)` fails).
7. **ID poisoning** on `/users/uidA/routineSteps/bad$id..!` -> Denied (`isValidId()` fails).
8. **Value poisoning** updating `/users/uidA` `displayName` to a 500-char string -> Denied (`displayName.size() <= 60` fails).
9. **Immutable ownerId hijack** updating `/users/uidA/routineSteps/st1` changing `ownerId` -> Denied (`incoming().ownerId == existing().ownerId` and `hasOnly` fail).
10. **Forged timestamp** creating `/users/uidA/chatMessages/m1` with past client `createdAt` -> Denied (`createdAt == request.time` fails).
11. **Oversized base64 blob** creating `/users/uidA/scans/s1` with `thumbnailDataUrl` > 180,000 chars -> Denied (`thumbnailDataUrl.size() <= 180000` fails).
12. **Unbounded array** updating `/users/uidA/routineLogs/2026-12-30` with 500 `completedStepIds` -> Denied (`completedStepIds.size() <= 100` fails).
