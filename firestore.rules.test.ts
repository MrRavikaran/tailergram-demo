import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
  entities: Record<string, { properties: Record<string, { maxLength?: number; pattern?: string }> }>;
  firestore: Record<string, unknown>;
};

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules enforces case-insensitive verified admin anti-spoofing and verified PII isolation', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /request\.auth\.token\.email\.lower\(\) == 'ravibsr2016@gmail\.com'/);
  assert.doesNotMatch(rulesText, /allow read:\s*if isSignedIn\(\);/);
  assert.doesNotMatch(rulesText, /allow list:\s*if isSignedIn\(\);/);
  assert.match(
    rulesText,
    /allow list:\s*if isVerifiedUser\(\) && \(isAdmin\(\) \|\| resource\.data\.ownerId == request\.auth\.uid\);/
  );
  assert.match(rulesText, /incoming\(\)\.email\.lower\(\) == request\.auth\.token\.email\.lower\(\)/);
});

test('firestore.rules blocks Dirty Dozen attacks via Master Gate, nested schemas, pricing bounds, COD lock, and terminal locks', () => {
  assert.match(rulesText, /isValidUserAccount\(incoming\(\), userId\)/);
  assert.match(rulesText, /isValidRoleProfile\(incoming\(\), userId, profileRole\)/);
  assert.match(rulesText, /isValidOrder\(incoming\(\), orderId\)/);
  assert.match(rulesText, /isValidSupportTicket\(incoming\(\), ticketId\)/);
  assert.match(rulesText, /isValidStageLogEntry\(data\.stageHistory\[0\]\)/);
  assert.match(rulesText, /isValidStageLogEntry\(data\.stageHistory\[data\.stageHistory\.size\(\) - 1\]\)/);
  assert.match(rulesText, /pricing\.totalAmount <= \(pricing\.stitchingCharge \+/);
  assert.match(rulesText, /pricing\.totalAmount <= 2000000/);
  assert.match(rulesText, /data\.quantity is int/);
  assert.match(rulesText, /r\.tailorRating is int/);
  assert.match(rulesText, /data\.experienceYears is int/);
  assert.match(rulesText, /data\.pickupOtp\.matches\('\^\[0-9\]\{4,8\}\$'\)/);
  assert.match(rulesText, /incoming\(\)\.stageHistory\.size\(\) == 1/);
  assert.match(rulesText, /incoming\(\)\.tailorId == ''/);
  assert.match(rulesText, /incoming\(\)\.paymentMethod != 'Cash on Delivery' \|\| incoming\(\)\.paymentStatus == 'Pending COD'/);
  assert.match(rulesText, /!exists\(\/databases\/\$\(database\)\/documents\/orders\/\$\(incoming\(\)\.orderId\)\)/);
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /incoming\(\)\.createdAtLabel == existing\(\)\.createdAtLabel/);
  assert.match(rulesText, /data\.specialties\.size\(\) <= 10/);
  assert.match(rulesText, /data\.stageHistory\.size\(\) <= 15/);
  assert.match(rulesText, /existing\(\)\.paymentStatus != 'Refunded'/);
  assert.match(rulesText, /existing\(\)\.status != 'Resolved'/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly/);
});

test('firebase-blueprint.json stays synchronized with hardened firestore.rules constraints', () => {
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/profiles/{profileRole}']);
  assert.ok(blueprint.firestore['/orders/{orderId}']);
  assert.ok(blueprint.firestore['/supportTickets/{ticketId}']);
  assert.equal(blueprint.entities.RoleProfile.properties.pincode.maxLength, 6);
  assert.equal(blueprint.entities.RoleProfile.properties.fullName.maxLength, 100);
  assert.equal(blueprint.entities.TailoringOrderRecord.properties.pickupAddress.maxLength, 260);
  assert.equal(blueprint.entities.TailoringOrderRecord.properties.pickupOtp.pattern, '^[0-9]{4,8}$');
  assert.equal(blueprint.entities.TailoringOrderRecord.properties.categoryId.pattern, '^[a-zA-Z0-9_\\-]+$');
  assert.equal(blueprint.entities.SupportTicketRecord.properties.message.maxLength, 1000);
});
