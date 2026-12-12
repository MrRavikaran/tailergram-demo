import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_ORDERS, INITIAL_TICKETS } from '../data/seedData';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  deserializeCloudOrder,
  deserializeCloudTicket,
  generateUniqueOrderId,
  generateUniqueTicketId,
  getUnsyncedCustomOrders,
  getUnsyncedCustomTickets,
  isBootstrapAdminEmail,
  mergeOrdersWithCloud,
  mergeTicketsWithCloud,
  sanitizeOrderForFirestore,
  sanitizeTicketForFirestore,
} from './cloudSyncHelpers';

test('isBootstrapAdminEmail matches owner email case-insensitively and rejects others', () => {
  assert.equal(isBootstrapAdminEmail(ADMIN_BOOTSTRAP_EMAIL), true);
  assert.equal(isBootstrapAdminEmail('ravibsr2016@gmail.com'), true);
  assert.equal(isBootstrapAdminEmail('customer@example.com'), false);
  assert.equal(isBootstrapAdminEmail(null), false);
});

test('sanitizeOrderForFirestore strips base64 photo blobs, bounds strings/arrays, and round-trips cleanly', () => {
  const sampleOrder = {
    ...INITIAL_ORDERS[0],
    id: 'TG2001',
    customerName: 'A'.repeat(140),
    customerPhone: '+91 96270 31550',
    pincode: '201009',
    sampleUploads: {
      oldGarmentPhoto: 'data:image/png;base64,HUGE_BLOB_SHOULD_NOT_ENTER_FIRESTORE',
      oldGarmentPhotoName: 'favorite-shirt.jpg',
      designPhoto: 'data:image/jpeg;base64,ANOTHER_HUGE_BLOB',
      designPhotoName: 'collar-style.png',
      specialInstructions: 'Keep collar crisp',
    },
    stageHistory: Array.from({ length: 20 }, (_, i) => ({
      stage: 'stitching' as const,
      timestamp: `Day ${i + 1}`,
      note: `Update ${i + 1}`,
    })),
  };

  const payload = sanitizeOrderForFirestore(sampleOrder, 'uid_test_123');
  assert.equal(payload.id, 'TG2001');
  assert.equal(payload.ownerId, 'uid_test_123');
  assert.equal(payload.customerName.length, 100);
  assert.equal(payload.stageHistory.length, 15);
  assert.equal('oldGarmentPhoto' in payload.sampleUploads, false);
  assert.equal('designPhoto' in payload.sampleUploads, false);
  assert.equal(payload.sampleUploads.oldGarmentPhotoName, 'favorite-shirt.jpg');
  assert.equal('review' in payload, false);

  const hydrated = deserializeCloudOrder(payload as unknown as Record<string, unknown>);
  assert.ok(hydrated);
  assert.equal(hydrated.id, 'TG2001');
  assert.equal(hydrated.syncedToCloud, true);
  assert.equal(hydrated.ownerId, 'uid_test_123');
  assert.equal(hydrated.sampleUploads.oldGarmentPhotoName, 'favorite-shirt.jpg');
});

test('sanitizeTicketForFirestore enforces blueprint bounds and round-trips cleanly', () => {
  const payload = sanitizeTicketForFirestore(
    {
      id: 'SUP-901',
      orderId: 'TG2001',
      customerName: 'Ravi Kumar',
      type: 'Alteration Request',
      message: 'X'.repeat(1200),
      status: 'Open',
      createdAt: '11 Dec 2026',
    },
    'uid_test_123'
  );

  assert.equal(payload.id, 'SUP-901');
  assert.equal(payload.message.length, 1000);
  assert.equal(payload.status, 'Open');

  const hydrated = deserializeCloudTicket(payload as unknown as Record<string, unknown>);
  assert.ok(hydrated);
  assert.equal(hydrated.id, 'SUP-901');
  assert.equal(hydrated.syncedToCloud, true);
});

test('mergeOrdersWithCloud & mergeTicketsWithCloud deduplicate by ID and preserve local image previews', () => {
  const localWithPhoto = {
    ...INITIAL_ORDERS[0],
    id: 'TG-CLOUD-1',
    sampleUploads: {
      oldGarmentPhoto: 'data:image/png;base64,LOCAL_PREVIEW',
      oldGarmentPhotoName: 'shirt.jpg',
      specialInstructions: 'Slim sleeves',
    },
  };
  const cloudUpdated = {
    ...INITIAL_ORDERS[0],
    id: 'TG-CLOUD-1',
    currentStage: 'stitching' as const,
    syncedToCloud: true,
    sampleUploads: {
      oldGarmentPhotoName: 'shirt.jpg',
      specialInstructions: 'Slim sleeves',
    },
  };

  const merged = mergeOrdersWithCloud([localWithPhoto, INITIAL_ORDERS[1]], [cloudUpdated]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'TG-CLOUD-1');
  assert.equal(merged[0].currentStage, 'stitching');
  assert.equal(merged[0].sampleUploads.oldGarmentPhoto, 'data:image/png;base64,LOCAL_PREVIEW');

  const mergedTickets = mergeTicketsWithCloud(INITIAL_TICKETS, [
    { ...INITIAL_TICKETS[0], status: 'Resolved', syncedToCloud: true },
    {
      id: 'SUP-999',
      orderId: 'TG-CLOUD-1',
      customerName: 'Aarav',
      type: 'General Help',
      message: 'Need evening delivery',
      status: 'Open',
      createdAt: '11 Dec 2026',
      syncedToCloud: true,
    },
  ]);
  assert.equal(mergedTickets.length, 2);
  assert.equal(mergedTickets.find((t) => t.id === INITIAL_TICKETS[0].id)?.status, 'Resolved');
});

test('getUnsyncedCustomOrders & getUnsyncedCustomTickets exclude seed records and already-synced records', () => {
  const customLocalOrder = { ...INITIAL_ORDERS[0], id: 'TG9001', syncedToCloud: false };
  const customSyncedOrder = { ...INITIAL_ORDERS[0], id: 'TG9002', syncedToCloud: true };
  const unsyncedOrders = getUnsyncedCustomOrders([
    ...INITIAL_ORDERS,
    customLocalOrder,
    customSyncedOrder,
  ]);
  assert.deepEqual(
    unsyncedOrders.map((o) => o.id),
    ['TG9001']
  );

  const customLocalTicket = { ...INITIAL_TICKETS[0], id: 'SUP-901', syncedToCloud: false };
  const unsyncedTickets = getUnsyncedCustomTickets([...INITIAL_TICKETS, customLocalTicket]);
  assert.deepEqual(
    unsyncedTickets.map((t) => t.id),
    ['SUP-901']
  );
});

test('generateUniqueOrderId & generateUniqueTicketId produce collision-free Firestore-safe codes', () => {
  const orderId = generateUniqueOrderId(['TG1001', 'TG1002'], new Date(1797000873286));
  assert.match(orderId, /^[a-zA-Z0-9_-]{4,64}$/);
  assert.equal(orderId.startsWith('TG'), true);

  const ticketId = generateUniqueTicketId(['SUP-201'], new Date(1797000873286));
  assert.match(ticketId, /^[a-zA-Z0-9_-]{4,64}$/);
  assert.equal(ticketId.startsWith('SUP-'), true);
});

test('sanitizeOrderForFirestore enforces pricing caps, numeric OTPs, valid emails, and safe partner/category IDs', () => {
  const hostileOrder = {
    ...INITIAL_ORDERS[0],
    id: 'TG-9999',
    customerEmail: 'not-a-valid-email',
    categoryId: 'men shirt / $bad!',
    couponCode: 'SAVE 50$%',
    pickupPartnerId: 'DP@01!',
    pickupOtp: 'HACK',
    deliveryOtp: '12',
    pricing: {
      stitchingCharge: 9_999_999,
      fabricCharge: 500,
      pickupCharge: 500_000,
      deliveryCharge: 45,
      expressCharge: 0,
      discountAmount: 5_000_000,
      totalAmount: 99_999_999,
      tailorPayout: 100,
      platformCommission: 100,
      deliveryPayout: 999_999,
    },
  };

  const payload = sanitizeOrderForFirestore(hostileOrder, 'uid_test_123');
  assert.equal(payload.customerEmail, '');
  assert.match(payload.categoryId, /^[a-zA-Z0-9_-]+$/);
  assert.match(payload.couponCode, /^[a-zA-Z0-9_-]*$/);
  assert.match(payload.pickupPartnerId, /^[a-zA-Z0-9_-]*$/);
  assert.match(payload.pickupOtp, /^[0-9]{4,8}$/);
  assert.match(payload.deliveryOtp, /^[0-9]{4,8}$/);
  assert.equal(payload.pricing.stitchingCharge, 1_000_000);
  assert.equal(payload.pricing.pickupCharge, 100_000);
  assert.equal(payload.pricing.deliveryPayout, 200_000);
  const gross =
    payload.pricing.stitchingCharge +
    payload.pricing.fabricCharge +
    payload.pricing.pickupCharge +
    payload.pricing.deliveryCharge +
    payload.pricing.expressCharge;
  assert.ok(payload.pricing.totalAmount <= gross);
  assert.ok(payload.pricing.discountAmount <= gross);
});

