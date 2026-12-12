import type {
  FabricSource,
  FitPreference,
  Measurements,
  OrderReview,
  OrderStageId,
  PaymentMethod,
  PricingBreakdown,
  SampleUploads,
  StageLogEntry,
  StitchMode,
  SupportTicket,
  TailoringOrder,
} from '../types/tailergram';

export const ADMIN_BOOTSTRAP_EMAIL = 'Ravibsr2016@gmail.com';

export const SEED_ORDER_IDS = new Set(['TG1001', 'TG1002', 'TG1003', 'TG1004']);
export const SEED_TICKET_IDS = new Set(['SUP-201']);

const VALID_STAGES = new Set<OrderStageId>([
  'order_placed',
  'pickup_assigned',
  'cloth_picked_up',
  'tailor_assigned',
  'stitching',
  'quality_check',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
]);

const VALID_PAYMENT_METHODS = new Set<PaymentMethod>([
  'UPI',
  'Cash on Delivery',
  'Debit/Credit Card',
  'Net Banking',
  'Wallet',
]);

const VALID_TICKET_TYPES = new Set<SupportTicket['type']>([
  'Alteration Request',
  'Pickup Delay',
  'Billing / Refund',
  'General Help',
]);

export function isBootstrapAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
}

export function sanitizeDocCode(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleaned.length >= 2) {
    return cleaned.slice(0, 64);
  }
  return `${fallbackPrefix}-${Date.now().toString(36).toUpperCase()}`.slice(0, 64);
}

export function generateUniqueOrderId(existingIds: string[], now = new Date()): string {
  const existingSet = new Set(existingIds);
  const stamp = String(now.getTime()).slice(-4);
  let candidate = `TG${1005 + existingIds.length}-${stamp}`;
  let counter = 1;
  while (existingSet.has(candidate)) {
    candidate = `TG${1005 + existingIds.length + counter}-${stamp}`;
    counter += 1;
  }
  return candidate;
}

export function generateUniqueTicketId(existingIds: string[], now = new Date()): string {
  const existingSet = new Set(existingIds);
  const stamp = String(now.getTime()).slice(-4);
  let candidate = `SUP-${201 + existingIds.length}-${stamp}`;
  let counter = 1;
  while (existingSet.has(candidate)) {
    candidate = `SUP-${201 + existingIds.length + counter}-${stamp}`;
    counter += 1;
  }
  return candidate;
}

function clampString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : fallback;
  return str.slice(0, maxLen);
}

function sanitizePhone(phone: string): string {
  const stripped = phone.replace(/[^0-9+\-\s]/g, '').trim();
  if (stripped.length >= 10 && stripped.length <= 20) return stripped;
  return '9627031550';
}

function sanitizePincode(pincode: string): string {
  const digits = pincode.replace(/\D/g, '').slice(0, 6);
  return digits.length === 6 ? digits : '201009';
}

function sanitizeFitPreference(value: unknown): FitPreference {
  if (value === 'Tailored' || value === 'Regular' || value === 'Relaxed') return value;
  return 'Tailored';
}

export interface FirestoreOrderPayload {
  id: string;
  ownerId: string;
  createdAtLabel: string;
  stitchMode: StitchMode;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupAddress: string;
  city: string;
  pincode: string;
  pickupSlot: string;
  categoryId: string;
  garmentName: string;
  quantity: number;
  fabricSource: FabricSource;
  designStyle: string;
  expectedDeliveryDate: string;
  isExpress: boolean;
  measurements: Measurements;
  sampleUploads: {
    oldGarmentPhotoName?: string;
    designPhotoName?: string;
    measurementChartName?: string;
    specialInstructions: string;
  };
  couponCode: string;
  paymentMethod: PaymentMethod;
  paymentStatus: TailoringOrder['paymentStatus'];
  pricing: PricingBreakdown;
  currentStage: OrderStageId;
  stageHistory: StageLogEntry[];
  pickupPartnerId: string;
  tailorId: string;
  deliveryPartnerId: string;
  pickupOtp: string;
  deliveryOtp: string;
  whatsappUpdatesEnabled: boolean;
  review?: OrderReview;
}

export function sanitizeOrderForFirestore(
  order: TailoringOrder,
  ownerId: string
): FirestoreOrderPayload {
  const cleanId = sanitizeDocCode(order.id, 'TG');
  const fitPreference = sanitizeFitPreference(order.measurements?.fitPreference);

  const measurements: Measurements = {
    height: clampString(order.measurements?.height, 32),
    shoulder: clampString(order.measurements?.shoulder, 32),
    chest: clampString(order.measurements?.chest, 32),
    waist: clampString(order.measurements?.waist, 32),
    hip: clampString(order.measurements?.hip, 32),
    sleeveLength: clampString(order.measurements?.sleeveLength, 32),
    shirtLength: clampString(order.measurements?.shirtLength, 32),
    pantLength: clampString(order.measurements?.pantLength, 32),
    fitPreference,
    additionalNotes: clampString(order.measurements?.additionalNotes, 500),
  };

  // Never persist base64 blobs to Firestore; keep metadata filenames & instructions only
  const sampleUploads: FirestoreOrderPayload['sampleUploads'] = {
    specialInstructions: clampString(order.sampleUploads?.specialInstructions, 500),
  };
  const oldPhotoName = clampString(order.sampleUploads?.oldGarmentPhotoName, 120);
  if (oldPhotoName) sampleUploads.oldGarmentPhotoName = oldPhotoName;
  const designPhotoName = clampString(order.sampleUploads?.designPhotoName, 120);
  if (designPhotoName) sampleUploads.designPhotoName = designPhotoName;
  const chartName = clampString(order.sampleUploads?.measurementChartName, 120);
  if (chartName) sampleUploads.measurementChartName = chartName;

  const safeStageHistory: StageLogEntry[] =
    Array.isArray(order.stageHistory) && order.stageHistory.length > 0
      ? order.stageHistory.slice(-15).map((entry) => ({
          stage: VALID_STAGES.has(entry.stage) ? entry.stage : 'order_placed',
          timestamp: clampString(entry.timestamp, 40, 'Just now') || 'Just now',
          note: clampString(entry.note, 240, 'Stage updated') || 'Stage updated',
        }))
      : [
          {
            stage: VALID_STAGES.has(order.currentStage) ? order.currentStage : 'order_placed',
            timestamp: clampString(order.createdAt, 40, 'Just now') || 'Just now',
            note: 'Order synced to Tailergram cloud.',
          },
        ];

  const clampNum = (val: unknown, max: number) =>
    Math.max(0, Math.min(max, Number.isFinite(Number(val)) ? Number(val) : 0));

  const stitchingCharge = clampNum(order.pricing?.stitchingCharge, 1_000_000);
  const fabricCharge = clampNum(order.pricing?.fabricCharge, 1_000_000);
  const pickupCharge = clampNum(order.pricing?.pickupCharge, 100_000);
  const deliveryCharge = clampNum(order.pricing?.deliveryCharge, 100_000);
  const expressCharge = clampNum(order.pricing?.expressCharge, 1_000_000);
  const grossSubtotal =
    stitchingCharge + fabricCharge + pickupCharge + deliveryCharge + expressCharge;
  const discountAmount = Math.min(
    clampNum(order.pricing?.discountAmount, 1_000_000),
    grossSubtotal
  );
  const totalAmount = Math.min(
    clampNum(order.pricing?.totalAmount, 2_000_000),
    grossSubtotal
  );

  const pricing: PricingBreakdown = {
    stitchingCharge,
    fabricCharge,
    pickupCharge,
    deliveryCharge,
    expressCharge,
    discountAmount,
    totalAmount,
    tailorPayout: clampNum(order.pricing?.tailorPayout, 1_000_000),
    platformCommission: clampNum(order.pricing?.platformCommission, 1_000_000),
    deliveryPayout: clampNum(order.pricing?.deliveryPayout, 200_000),
  };

  const pickupAddressRaw = clampString(order.pickupAddress, 260);
  const pickupAddress =
    pickupAddressRaw.length >= 5 ? pickupAddressRaw : 'Ghaziabad Doorstep Pickup';

  const cityRaw = clampString(order.city, 80);
  const city = cityRaw.length >= 2 ? cityRaw : 'Ghaziabad';

  const pickupSlotRaw = clampString(order.pickupSlot, 80);
  const pickupSlot = pickupSlotRaw.length >= 2 ? pickupSlotRaw : '10:00 AM – 1:00 PM';

  const sanitizeOptionalCode = (val: unknown, maxLen: number): string =>
    clampString(val, maxLen).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);

  const sanitizeNumericOtp = (val: unknown, fallback: string): string => {
    const digits = clampString(val, 16).replace(/\D/g, '');
    if (digits.length >= 4 && digits.length <= 8) return digits;
    return fallback;
  };

  const rawCustomerEmail = clampString(order.customerEmail, 160);
  const customerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawCustomerEmail)
    ? rawCustomerEmail
    : '';

  const paymentMethod: PaymentMethod = VALID_PAYMENT_METHODS.has(order.paymentMethod)
    ? order.paymentMethod
    : 'Cash on Delivery';

  const rawPaymentStatus: TailoringOrder['paymentStatus'] =
    order.paymentStatus === 'Paid' ||
    order.paymentStatus === 'Pending COD' ||
    order.paymentStatus === 'Refunded'
      ? order.paymentStatus
      : 'Pending COD';

  const categoryIdClean = sanitizeOptionalCode(order.categoryId, 64) || 'custom';

  const payload: FirestoreOrderPayload = {
    id: cleanId,
    ownerId: ownerId.trim().slice(0, 128),
    createdAtLabel: clampString(order.createdAt, 40, 'Today') || 'Today',
    stitchMode: order.stitchMode === 'like_old_clothes' ? 'like_old_clothes' : 'new_clothes',
    customerName: clampString(order.customerName, 100, 'Tailergram Customer') || 'Tailergram Customer',
    customerPhone: sanitizePhone(order.customerPhone),
    customerEmail,
    pickupAddress,
    city,
    pincode: sanitizePincode(order.pincode),
    pickupSlot,
    categoryId: categoryIdClean,
    garmentName: clampString(order.garmentName, 160, 'Custom Stitch Order') || 'Custom Stitch Order',
    quantity: Math.max(1, Math.min(50, Math.round(Number(order.quantity) || 1))),
    fabricSource:
      order.fabricSource === 'tailergram_fabric' ? 'tailergram_fabric' : 'customer_fabric',
    designStyle: clampString(order.designStyle, 200),
    expectedDeliveryDate: clampString(order.expectedDeliveryDate, 40, 'Within 5 days') || 'Within 5 days',
    isExpress: Boolean(order.isExpress),
    measurements,
    sampleUploads,
    couponCode: sanitizeOptionalCode(order.couponCode, 40),
    paymentMethod,
    paymentStatus: rawPaymentStatus,
    pricing,
    currentStage: VALID_STAGES.has(order.currentStage) ? order.currentStage : 'order_placed',
    stageHistory: safeStageHistory,
    pickupPartnerId: sanitizeOptionalCode(order.pickupPartnerId, 64),
    tailorId: sanitizeOptionalCode(order.tailorId, 64),
    deliveryPartnerId: sanitizeOptionalCode(order.deliveryPartnerId, 64),
    pickupOtp: sanitizeNumericOtp(order.pickupOtp, '4281'),
    deliveryOtp: sanitizeNumericOtp(order.deliveryOtp, '8392'),
    whatsappUpdatesEnabled: Boolean(order.whatsappUpdatesEnabled),
  };

  if (order.review) {
    payload.review = {
      tailorRating: Math.max(1, Math.min(5, Math.round(order.review.tailorRating || 5))),
      deliveryRating: Math.max(1, Math.min(5, Math.round(order.review.deliveryRating || 5))),
      comment: clampString(order.review.comment, 500),
      submittedAt: clampString(order.review.submittedAt, 40, 'Just now') || 'Just now',
    };
  }

  return payload;
}

export function deserializeCloudOrder(data: Record<string, unknown>): TailoringOrder | null {
  const id = typeof data.id === 'string' ? data.id : '';
  if (!id) return null;

  const rawMeasurements = (data.measurements ?? {}) as Partial<Measurements>;
  const rawSamples = (data.sampleUploads ?? {}) as Partial<SampleUploads>;
  const rawPricing = (data.pricing ?? {}) as Partial<PricingBreakdown>;
  const rawHistory = Array.isArray(data.stageHistory) ? data.stageHistory : [];
  const rawReview = data.review as Partial<OrderReview> | undefined;

  const createdAtLabel =
    typeof data.createdAtLabel === 'string' && data.createdAtLabel.trim()
      ? data.createdAtLabel
      : 'Synced';

  const order: TailoringOrder = {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    syncedToCloud: true,
    createdAt: createdAtLabel,
    stitchMode: data.stitchMode === 'like_old_clothes' ? 'like_old_clothes' : 'new_clothes',
    customerName: String(data.customerName ?? 'Customer'),
    customerPhone: String(data.customerPhone ?? ''),
    customerEmail: String(data.customerEmail ?? ''),
    pickupAddress: String(data.pickupAddress ?? ''),
    city: String(data.city ?? 'Ghaziabad'),
    pincode: String(data.pincode ?? '201009'),
    pickupSlot: String(data.pickupSlot ?? ''),
    categoryId: String(data.categoryId ?? 'custom'),
    garmentName: String(data.garmentName ?? 'Custom Stitch Order'),
    quantity: Number(data.quantity ?? 1),
    fabricSource:
      data.fabricSource === 'tailergram_fabric' ? 'tailergram_fabric' : 'customer_fabric',
    designStyle: String(data.designStyle ?? ''),
    expectedDeliveryDate: String(data.expectedDeliveryDate ?? ''),
    isExpress: Boolean(data.isExpress),
    measurements: {
      height: String(rawMeasurements.height ?? ''),
      shoulder: String(rawMeasurements.shoulder ?? ''),
      chest: String(rawMeasurements.chest ?? ''),
      waist: String(rawMeasurements.waist ?? ''),
      hip: String(rawMeasurements.hip ?? ''),
      sleeveLength: String(rawMeasurements.sleeveLength ?? ''),
      shirtLength: String(rawMeasurements.shirtLength ?? ''),
      pantLength: String(rawMeasurements.pantLength ?? ''),
      fitPreference: sanitizeFitPreference(rawMeasurements.fitPreference),
      additionalNotes: String(rawMeasurements.additionalNotes ?? ''),
    },
    sampleUploads: {
      oldGarmentPhotoName: rawSamples.oldGarmentPhotoName,
      designPhotoName: rawSamples.designPhotoName,
      measurementChartName: rawSamples.measurementChartName,
      specialInstructions: String(rawSamples.specialInstructions ?? ''),
    },
    couponCode: String(data.couponCode ?? ''),
    paymentMethod: VALID_PAYMENT_METHODS.has(data.paymentMethod as PaymentMethod)
      ? (data.paymentMethod as PaymentMethod)
      : 'Cash on Delivery',
    paymentStatus:
      data.paymentStatus === 'Paid' ||
      data.paymentStatus === 'Pending COD' ||
      data.paymentStatus === 'Refunded'
        ? data.paymentStatus
        : 'Pending COD',
    pricing: {
      stitchingCharge: Number(rawPricing.stitchingCharge ?? 0),
      fabricCharge: Number(rawPricing.fabricCharge ?? 0),
      pickupCharge: Number(rawPricing.pickupCharge ?? 0),
      deliveryCharge: Number(rawPricing.deliveryCharge ?? 0),
      expressCharge: Number(rawPricing.expressCharge ?? 0),
      discountAmount: Number(rawPricing.discountAmount ?? 0),
      totalAmount: Number(rawPricing.totalAmount ?? 0),
      tailorPayout: Number(rawPricing.tailorPayout ?? 0),
      platformCommission: Number(rawPricing.platformCommission ?? 0),
      deliveryPayout: Number(rawPricing.deliveryPayout ?? 0),
    },
    currentStage: VALID_STAGES.has(data.currentStage as OrderStageId)
      ? (data.currentStage as OrderStageId)
      : 'order_placed',
    stageHistory: rawHistory.map((item) => {
      const entry = (item ?? {}) as Partial<StageLogEntry>;
      return {
        stage: VALID_STAGES.has(entry.stage as OrderStageId)
          ? (entry.stage as OrderStageId)
          : 'order_placed',
        timestamp: String(entry.timestamp ?? 'Synced'),
        note: String(entry.note ?? ''),
      };
    }),
    pickupPartnerId:
      typeof data.pickupPartnerId === 'string' && data.pickupPartnerId
        ? data.pickupPartnerId
        : undefined,
    tailorId:
      typeof data.tailorId === 'string' && data.tailorId ? data.tailorId : undefined,
    deliveryPartnerId:
      typeof data.deliveryPartnerId === 'string' && data.deliveryPartnerId
        ? data.deliveryPartnerId
        : undefined,
    pickupOtp: String(data.pickupOtp ?? '4281'),
    deliveryOtp: String(data.deliveryOtp ?? '8392'),
    whatsappUpdatesEnabled: Boolean(data.whatsappUpdatesEnabled),
  };

  if (rawReview && typeof rawReview.tailorRating === 'number') {
    order.review = {
      tailorRating: rawReview.tailorRating,
      deliveryRating: Number(rawReview.deliveryRating ?? 5),
      comment: String(rawReview.comment ?? ''),
      submittedAt: String(rawReview.submittedAt ?? 'Synced'),
    };
  }

  return order;
}

export interface FirestoreTicketPayload {
  id: string;
  ownerId: string;
  orderId: string;
  customerName: string;
  type: SupportTicket['type'];
  message: string;
  status: SupportTicket['status'];
  createdAtLabel: string;
}

export function sanitizeTicketForFirestore(
  ticket: SupportTicket,
  ownerId: string
): FirestoreTicketPayload {
  const msgRaw = clampString(ticket.message, 1000);
  return {
    id: sanitizeDocCode(ticket.id, 'SUP'),
    ownerId: ownerId.trim().slice(0, 128),
    orderId: sanitizeDocCode(ticket.orderId, 'TG'),
    customerName: clampString(ticket.customerName, 100, 'Customer') || 'Customer',
    type: VALID_TICKET_TYPES.has(ticket.type) ? ticket.type : 'General Help',
    message: msgRaw.length >= 2 ? msgRaw : 'Support request',
    status: ticket.status === 'Resolved' ? 'Resolved' : 'Open',
    createdAtLabel: clampString(ticket.createdAt, 40, 'Today') || 'Today',
  };
}

export function deserializeCloudTicket(data: Record<string, unknown>): SupportTicket | null {
  const id = typeof data.id === 'string' ? data.id : '';
  if (!id) return null;

  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    syncedToCloud: true,
    orderId: String(data.orderId ?? ''),
    customerName: String(data.customerName ?? 'Customer'),
    type: VALID_TICKET_TYPES.has(data.type as SupportTicket['type'])
      ? (data.type as SupportTicket['type'])
      : 'General Help',
    message: String(data.message ?? ''),
    status: data.status === 'Resolved' ? 'Resolved' : 'Open',
    createdAt:
      typeof data.createdAtLabel === 'string' && data.createdAtLabel.trim()
        ? data.createdAtLabel
        : 'Synced',
  };
}

/**
 * Merges real-time cloud orders onto local/seed orders:
 * - Cloud orders take precedence for matching IDs (preserving any local preview image data URLs if present).
 * - Cloud-first ordering puts real cloud orders at the top, followed by remaining local/seed orders.
 */
export function mergeOrdersWithCloud(
  localOrders: TailoringOrder[],
  cloudOrders: TailoringOrder[]
): TailoringOrder[] {
  const localById = new Map(localOrders.map((o) => [o.id, o]));
  const cloudIds = new Set<string>();

  const enrichedCloud = cloudOrders.map((cloudOrder) => {
    cloudIds.add(cloudOrder.id);
    const localMatch = localById.get(cloudOrder.id);
    if (!localMatch) return cloudOrder;
    return {
      ...cloudOrder,
      sampleUploads: {
        ...cloudOrder.sampleUploads,
        oldGarmentPhoto: localMatch.sampleUploads.oldGarmentPhoto,
        designPhoto: localMatch.sampleUploads.designPhoto,
        measurementChart: localMatch.sampleUploads.measurementChart,
      },
    };
  });

  const remainingLocal = localOrders.filter((order) => !cloudIds.has(order.id));
  return [...enrichedCloud, ...remainingLocal];
}

export function mergeTicketsWithCloud(
  localTickets: SupportTicket[],
  cloudTickets: SupportTicket[]
): SupportTicket[] {
  const cloudIds = new Set(cloudTickets.map((t) => t.id));
  const remainingLocal = localTickets.filter((ticket) => !cloudIds.has(ticket.id));
  return [...cloudTickets, ...remainingLocal];
}

export function getUnsyncedCustomOrders(orders: TailoringOrder[]): TailoringOrder[] {
  return orders.filter((order) => !order.syncedToCloud && !SEED_ORDER_IDS.has(order.id));
}

export function getUnsyncedCustomTickets(tickets: SupportTicket[]): SupportTicket[] {
  return tickets.filter((ticket) => !ticket.syncedToCloud && !SEED_TICKET_IDS.has(ticket.id));
}
