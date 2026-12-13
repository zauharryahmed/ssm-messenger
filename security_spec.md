# Security Specification — SSM (Sapa Sapa Messenger)

## 1. Data Invariants
1. **Identity & PII Isolation**: `users/{userId}` stores the user's `email` (PII) and is strictly readable/writable only by the owner (`request.auth.uid == userId`). Public discovery by 10-character PIN uses `pinDirectory/{pin}` which excludes `email` and forbids `list` scraping.
2. **Unique 10-Char PIN Binding**: A `pinDirectory/{pin}` document can only be created if `pin` matches `^[A-HJ-NP-Z2-9]{10}$` and `uid == request.auth.uid`, and can never be reassigned to another UID.
3. **Chat Participation Boundary**: Only the two UIDs in `chats/{chatId}.participants` may read or update the chat thread or read/write messages in `chats/{chatId}/messages/{messageId}`.
4. **Deterministic Chat ID**: `chatId` must equal `uidA + '_' + uidB` matching the two distinct UIDs in `participants`.
5. **Sender Integrity & Soft-Delete Protection**: Messages can only be created with `senderId == request.auth.uid`, `status == 'sent'`, `isDeleted == false`, and server `timestamp == request.time`. Only the sender may soft-delete (`isDeleted: true`); only the recipient may mark `status: 'read'`.
6. **Payload Bounds**: All strings, Base64 images (`<= 300000` chars), coordinates, and reply objects are strictly bounded.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `users/userA` -> `PERMISSION_DENIED`
2. Cross-user `get` or `list` on `users/userB` to harvest `email` PII -> `PERMISSION_DENIED`
3. Broad `list` query on `pinDirectory` to scrape all registered PINs -> `PERMISSION_DENIED`
4. Forged `pinDirectory/INVALID123` with lowercase or ambiguous chars (`O`, `0`, `I`, `1`) -> `PERMISSION_DENIED`
5. Shadow field injection (`isAdmin: true`) in `users/{uid}` -> `PERMISSION_DENIED`
6. Spoofed `uid` in `pinDirectory/{pin}` claiming another user's UID -> `PERMISSION_DENIED`
7. Creating a chat `chats/userA_userB` without `request.auth.uid` in `participants` -> `PERMISSION_DENIED`
8. Unbounded or >2 participant list in `chats/{chatId}` -> `PERMISSION_DENIED`
9. Non-participant reading or writing `chats/userA_userB/messages/msg1` -> `PERMISSION_DENIED`
10. Sender spoofing (`senderId: 'victimUid'`) in `messages` -> `PERMISSION_DENIED`
11. Recipient soft-deleting sender's message (`isDeleted: true`) -> `PERMISSION_DENIED`
12. Sender forging read receipt (`status: 'read'` on create or update by sender) -> `PERMISSION_DENIED`
