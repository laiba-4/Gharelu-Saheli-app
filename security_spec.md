# Gharelu Saheli — Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every household record (`UserProfile`, `Expense`, `RecurringBill`, `SavingsGoal`, `MonthlyReflection`) belongs exclusively to `request.auth.uid`. No cross-user reads, lists, creates, updates, or deletes are permitted.
2. **Verified Account Gate**: All authenticated read/write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Identity & Creation Time**: `ownerId` and `createdAt` can never be mutated after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Strict Allowlisted Schema**: Every document enforces exact `hasAll` and `hasOnly` field checks so ghost fields (e.g., `role`, `isAdmin`, `isVerified`) are rejected.
5. **Path Variable Hardening**: Every single-document operation (`get`, `create`, `update`, `delete`) validates document IDs via `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and `monthKey` via `^[0-9]{4}-[0-9]{2}$`.
6. **Bounded Strings & Values**: All string fields have strict `.size()` limits (`title <= 140`, `note <= 240`, `text <= 2000`), amounts are bounded positive numbers (`> 0 && <= 100000000`), and enums strictly match allowed categories and payment methods.
7. **Secure List Queries**: Every `allow list` rule evaluates `resource.data.ownerId == request.auth.uid` without using `get()`/`exists()` inside `allow list`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uidA/expenses/exp1` with `auth == null`.
2. **Unverified Email Write**: `CREATE /users/uidA/expenses/exp1` with `email_verified: false`.
3. **Cross-User Read**: `GET /users/uidB/expenses/exp1` signed in as `uidA`.
4. **Identity Spoofing on Create**: `CREATE /users/uidA/expenses/exp1` with `ownerId: "uidB"`.
5. **Shadow Ghost Field Injection**: `CREATE /users/uidA` with extra field `isAdmin: true`.
6. **Owner Escalation on Update**: `UPDATE /users/uidA/expenses/exp1` mutating `ownerId`.
7. **Immutable Timestamp Tampering**: `UPDATE /users/uidA/expenses/exp1` modifying `createdAt`.
8. **Backdated Client Timestamp**: `CREATE /users/uidA/expenses/exp1` where `createdAt != request.time`.
9. **ID Poisoning**: `CREATE /users/uidA/expenses/<200-char-invalid-id>` failing `isValidId()`.
10. **Oversized String DoW Attack**: `CREATE /users/uidA/expenses/exp1` with 500-char `title`.
11. **Invalid Enum Value**: `CREATE /users/uidA/expenses/exp1` with `category: "crypto"`.
12. **Negative Amount Poisoning**: `CREATE /users/uidA/expenses/exp1` with `amount: -5000`.
