# Tailergram Firestore Security Specification (Hardened Audit v2)

## 1. Data Invariants
1. **Default Deny**: Every unmatched path under `/databases/{database}/documents` is denied for all reads and writes.
2. **Verified PII Isolation**: User accounts (`/users/{userId}`), role profiles (`/users/{userId}/profiles/{profileRole}`), tailoring orders (`/orders/{orderId}`), and support tickets (`/supportTickets/{ticketId}`) contain PII (names, phone numbers, emails, doorstep addresses). All `get`, `list`, `create`, `update`, and `delete` operations require `isVerifiedUser()` (`request.auth != null && request.auth.token.email_verified == true`) plus ownership (`request.auth.uid == userId` / `resource.data.ownerId == request.auth.uid`) or verified admin (`isAdmin()`).
3. **Case-Insensitive Verified Admin Gate**: `isAdmin()` requires `isVerifiedUser()` AND (`request.auth.token.email.lower() == 'ravibsr2016@gmail.com'` OR `exists(/databases/$(database)/documents/admins/$(request.auth.uid))`), eliminating both unverified email spoofing and case-mismatch lockouts.
4. **Master Gate Relational Sync**: A role profile under `/users/{userId}/profiles/{profileRole}` can only be created or updated if the parent `/users/{userId}` document exists (or is atomically created in the same batch via `existsAfter`).
5. **Account Email & Role Path Binding**:
   - `{profileRole}` MUST match `['customer', 'delivery', 'tailor']` and equal `incoming().role`. Users cannot self-assign `admin` privileges.
   - Non-admin users creating or updating `/users/{userId}` must match `incoming().email.lower() == request.auth.token.email.lower()` and pass email format regex validation.
6. **Strict Validation Blueprints & Nested Map Guarding**:
   - Every create and update runs through `isValidUserAccount()`, `isValidRoleProfile()`, `isValidOrder()`, or `isValidSupportTicket()` enforcing strict keys (`hasAll` + `hasOnly`), string bounds, integer checks (`is int` on `quantity`, `experienceYears`, `tailorRating`, `deliveryRating`), regex guards (`isValidId`, `isValidDocCode`, 6-digit pincode, 4–8 digit numeric OTPs, safe partner/category/coupon IDs, email format), bounded lists (`specialties.size() <= 10`, `stageHistory.size() <= 15`), and strict nested schema checks on BOTH first and last `stageHistory` entries (`isValidStageLogEntry`).
   - Pricing maps enforce non-negative upper bounds (`<= 1,000,000` per component, `<= 2,000,000` total) and arithmetic consistency (`discountAmount <= grossSubtotal` and `totalAmount <= grossSubtotal`).
7. **Customer Order Creation Integrity**:
   - Non-admin order creation must start at `currentStage == 'order_placed'`, `stageHistory.size() == 1` with `stageHistory[0].stage == 'order_placed'`, unassigned partner IDs (`pickupPartnerId == ''`, `tailorId == ''`, `deliveryPartnerId == ''`), no pre-attached `review`, `paymentStatus != 'Refunded'`, and COD orders locked to `paymentStatus == 'Pending COD'`.
8. **Cross-Order Support Ticket Ownership Guard**:
   - Creating a support ticket referencing an order that already exists in `/orders/{orderId}` requires either `isAdmin()` or ownership of that cloud order (`get(...).data.ownerId == request.auth.uid`).
9. **Tiered Identity, Immutable Audit Fields & Terminal State Locks**:
   - `id`, `uid`, `ownerId`, `role`, `createdAt`, `createdAtLabel` are immutable on updates; `createdAt` and `updatedAt` strictly enforce `request.time`.
   - On `/orders/{orderId}`, verified admins update operational fields (`currentStage`, `stageHistory`, partner assignments, payment status, expected delivery, WhatsApp flag). Owners can only toggle `whatsappUpdatesEnabled` or submit a single post-delivery `review` when `currentStage == 'delivered'` and no review exists yet, and cannot modify `Refunded` orders.
   - On `/supportTickets/{ticketId}`, verified admins resolve/update tickets. Owners can only edit `message` while `status == 'Open'`; once `Resolved`, non-admin updates are blocked.
10. **Compact Document Storage**: Base64 photo blobs are never stored in `/orders/{orderId}`; only bounded filenames and special instructions are persisted in `sampleUploads`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated / Unverified Read**: `GET /orders/TG1001` or `LIST /orders` with `auth == null` or `email_verified == false`.
2. **Cross-User PII Read**: `GET /orders/TG1001` or `LIST /orders` signed in as `uid_b` (non-admin) attempting to read `uid_a`'s orders or tickets.
3. **Unverified Admin Email Spoof**: `LIST /orders` with `email: "ravibsr2016@gmail.com"` and `email_verified: false`.
4. **Cross-User Identity / Email Spoofing**: `CREATE /orders/TG9999` signed in as `uid_b` with `ownerId: "uid_a"`, or `CREATE /users/uid_b` with another user's email address.
5. **Ghost / Shadow Field Injection (Root & Nested)**: `CREATE /orders/TG9999` with extra root key `isAdmin: true` OR extra nested key inside `stageHistory[0]` (`{ stage: 'order_placed', timestamp: 'Now', note: 'ok', evilBlob: '...' }`).
6. **Self-Assigned Admin Role or Pre-Assigned Partners**: `CREATE /users/uid_a/profiles/admin` with `role: "admin"`, or customer `CREATE /orders/TG9999` with `tailorId: "T-01"` or `paymentMethod: "Cash on Delivery"` + `paymentStatus: "Paid"`.
7. **Orphaned Profile Write (Master Gate Bypass)**: `CREATE /users/uid_a/profiles/customer` when parent `/users/uid_a` does not exist and is not created in the same batch.
8. **Client-Forged Timestamp or Immutable Field Tampering**: `CREATE` with client timestamp instead of `request.time`, or `UPDATE` modifying `ownerId`, `id`, `createdAt`, or `createdAtLabel`.
9. **Pricing Overflow / Arithmetic Forgery**: `CREATE /orders/TG9999` with `pricing.totalAmount: 999999999` or `pricing.totalAmount` exceeding gross subtotal.
10. **Terminal State Bypass (Resolved Ticket / Refunded Order / Duplicate Review)**: Non-admin `UPDATE /supportTickets/SUP-201` when `status == 'Resolved'`, non-admin `UPDATE /orders/TG1001` when `paymentStatus == 'Refunded'`, or second review submission after `review` already exists.
11. **Value Poisoning & Cross-Order Ticket Spoofing**: Setting `review.tailorRating` to `4.5`, `pickupOtp` to `"HACK"`, `message` to 5,000 chars, or opening a support ticket against another customer's existing cloud order ID.
12. **Array Exhaustion Attack**: `CREATE /orders/TG9999` with 25 `stageHistory` items (or >1 item for customer create), or `CREATE /users/uid_a/profiles/tailor` with 25 `specialties`.

## 3. Red Team Audit Checklist
- **Shadow Update Test**: Blocked by strict `hasAll`/`hasOnly` on root docs, nested maps (`pricing`, `measurements`, `sampleUploads`, `review`, `stageHistory` entries), and `affectedKeys().hasOnly(...)` on every update action.
- **Email Spoofing Test**: Blocked by `request.auth.token.email_verified == true` inside `isVerifiedUser()` and `isAdmin()`, with case-insensitive `.lower()` comparison.
- **PII Blanket Test**: Blocked by verified owner-only `isOwner()` / `isRecordOwner()` or `isAdmin()` across every `get` and `list` rule.
- **Query Trust Test**: `allow list` on `/orders` and `/supportTickets` explicitly checks `isVerifiedUser() && (isAdmin() || resource.data.ownerId == request.auth.uid)`.
- **Value Poisoning Test**: Blocked because `isValidOrder(incoming(), orderId)` and `isValidSupportTicket(incoming(), ticketId)` wrap every create and update block before action branches.
