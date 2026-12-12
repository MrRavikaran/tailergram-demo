import type {
  BusinessRequirementsPlan,
  Coupon,
  FabricSource,
  FitPreference,
  GarmentAudience,
  GarmentCategory,
  Measurements,
  OrderStageId,
  OrderStageMeta,
  PricingBreakdown,
  SelectedCostumeItem,
  StitchMode,
  TailoringOrder,
} from '../types/tailergram';

export const ORDER_STAGES: OrderStageMeta[] = [
  {
    id: 'order_placed',
    stepNumber: 1,
    label: 'Order Placed',
    description: 'Order confirmed with measurements and pickup schedule.',
    owner: 'Customer',
  },
  {
    id: 'pickup_assigned',
    stepNumber: 2,
    label: 'Pickup Assigned',
    description: 'A verified pickup partner is scheduled for doorstep collection.',
    owner: 'Admin',
  },
  {
    id: 'cloth_picked_up',
    stepNumber: 3,
    label: 'Cloth Picked Up',
    description: 'Fabric and reference sample collected safely from your doorstep.',
    owner: 'Pickup Partner',
  },
  {
    id: 'tailor_assigned',
    stepNumber: 4,
    label: 'Tailor Assigned',
    description: 'Order matched and handed over to a specialist master tailor.',
    owner: 'Admin',
  },
  {
    id: 'stitching',
    stepNumber: 5,
    label: 'Stitching',
    description: 'Pattern drafting, hand cutting, and custom tailoring in progress.',
    owner: 'Tailor',
  },
  {
    id: 'quality_check',
    stepNumber: 6,
    label: 'Quality Check',
    description: 'Seam finish, buttonholes, pressing, and measurement verification.',
    owner: 'Tailor',
  },
  {
    id: 'ready_for_delivery',
    stepNumber: 7,
    label: 'Ready for Delivery',
    description: 'Garment steam-pressed and packed in a breathable cotton bag.',
    owner: 'Tailor',
  },
  {
    id: 'out_for_delivery',
    stepNumber: 8,
    label: 'Out for Delivery',
    description: 'Delivery partner is on the way to your doorstep.',
    owner: 'Delivery Partner',
  },
  {
    id: 'delivered',
    stepNumber: 9,
    label: 'Delivered',
    description: 'Finished garment handed over. Free alteration cover active for 7 days.',
    owner: 'Delivery Partner',
  },
];

export const PICKUP_FEE_INR = 45;
export const DELIVERY_FEE_INR = 45;
export const EXPRESS_SURCHARGE_PER_ITEM_INR = 180;

export function getStageIndex(stage: OrderStageId): number {
  return ORDER_STAGES.findIndex((item) => item.id === stage);
}

export function getStageMeta(stage: OrderStageId): OrderStageMeta {
  return ORDER_STAGES[getStageIndex(stage)] ?? ORDER_STAGES[0];
}

export function getNextStage(stage: OrderStageId): OrderStageId | null {
  const index = getStageIndex(stage);
  if (index < 0 || index >= ORDER_STAGES.length - 1) {
    return null;
  }
  return ORDER_STAGES[index + 1].id;
}

export interface CalculatePricingInput {
  category: GarmentCategory;
  quantity: number;
  fabricSource: FabricSource;
  isExpress: boolean;
  couponCode?: string;
  coupons: Coupon[];
  platformCommissionPercent?: number;
}

export function calculateOrderPricing(input: CalculatePricingInput): {
  pricing: PricingBreakdown;
  appliedCoupon: Coupon | null;
  couponError: string | null;
} {
  const qty = Math.max(1, Math.min(20, Math.floor(input.quantity || 1)));
  const commissionRate = Math.max(10, Math.min(50, input.platformCommissionPercent ?? 30)) / 100;

  const stitchingCharge = input.category.stitchingPrice * qty;
  const fabricCharge =
    input.fabricSource === 'tailergram_fabric' ? input.category.fabricAddonPrice * qty : 0;
  const pickupCharge = PICKUP_FEE_INR;
  const deliveryCharge = DELIVERY_FEE_INR;
  const expressCharge = input.isExpress ? EXPRESS_SURCHARGE_PER_ITEM_INR * qty : 0;

  const subtotalBeforeDiscount =
    stitchingCharge + fabricCharge + pickupCharge + deliveryCharge + expressCharge;

  let appliedCoupon: Coupon | null = null;
  let couponError: string | null = null;
  let discountAmount = 0;

  const normalizedCode = (input.couponCode ?? '').trim().toUpperCase();
  if (normalizedCode) {
    const match = input.coupons.find(
      (c) => c.code.toUpperCase() === normalizedCode && c.active
    );
    if (!match) {
      couponError = `Coupon "${normalizedCode}" is not active or not recognized.`;
    } else if (subtotalBeforeDiscount < match.minOrder) {
      couponError = `Minimum order of ₹${match.minOrder} required for ${match.code}.`;
    } else {
      appliedCoupon = match;
      if (match.type === 'flat') {
        discountAmount = Math.min(match.value, subtotalBeforeDiscount);
      } else {
        discountAmount = Math.round((stitchingCharge * match.value) / 100);
      }
    }
  }

  const totalAmount = Math.max(0, subtotalBeforeDiscount - discountAmount);
  const tailorPayout = Math.round(stitchingCharge * (1 - commissionRate));
  const deliveryPayout = Math.round((pickupCharge + deliveryCharge) * 0.78);
  const platformCommission = Math.max(
    0,
    stitchingCharge - tailorPayout + Math.round(fabricCharge * 0.2) + Math.round(expressCharge * 0.4)
  );

  return {
    pricing: {
      stitchingCharge,
      fabricCharge,
      pickupCharge,
      deliveryCharge,
      expressCharge,
      discountAmount,
      totalAmount,
      tailorPayout,
      platformCommission,
      deliveryPayout,
    },
    appliedCoupon,
    couponError,
  };
}

export interface BookingValidationInput {
  stitchMode: StitchMode;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupAddress: string;
  city: string;
  pincode: string;
  categoryId: string;
  quantity: number;
  expectedDeliveryDate: string;
  measurements: Measurements;
  useOldGarmentAsMeasurement: boolean;
}

export interface BookingValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateBookingForm(input: BookingValidationInput): BookingValidationResult {
  const errors: Record<string, string> = {};

  if (!input.customerName.trim() || input.customerName.trim().length < 2) {
    errors.customerName = 'Please enter the customer full name.';
  }

  const digits = input.customerPhone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    errors.customerPhone = 'Enter a valid 10-digit mobile number.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customerEmail.trim())) {
    errors.customerEmail = 'Enter a valid email address for order receipts.';
  }

  if (!input.pickupAddress.trim() || input.pickupAddress.trim().length < 8) {
    errors.pickupAddress = 'Enter house/flat number, street, and landmark for doorstep pickup.';
  }

  if (!input.city.trim()) {
    errors.city = 'Enter your city.';
  }

  if (!/^\d{6}$/.test(input.pincode.trim())) {
    errors.pincode = 'Enter a valid 6-digit pincode.';
  }

  if (!input.categoryId) {
    errors.categoryId = 'Select a garment category.';
  }

  if (!Number.isFinite(input.quantity) || input.quantity < 1 || input.quantity > 20) {
    errors.quantity = 'Quantity must be between 1 and 20 garments.';
  }

  if (!input.expectedDeliveryDate) {
    errors.expectedDeliveryDate = 'Select an expected delivery date.';
  }

  const needsManualMeasurements =
    input.stitchMode === 'new_clothes' || !input.useOldGarmentAsMeasurement;

  if (needsManualMeasurements) {
    if (!input.measurements.chest.trim()) {
      errors.chest = 'Chest measurement (in inches) is required for custom stitching.';
    }
    if (!input.measurements.waist.trim()) {
      errors.waist = 'Waist measurement (in inches) is required.';
    }
    if (!input.measurements.shoulder.trim()) {
      errors.shoulder = 'Shoulder width (in inches) is required.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateNextOrderCode(existingOrders: TailoringOrder[]): string {
  const maxNum = existingOrders.reduce((acc, order) => {
    const match = order.id.match(/TG(\d+)/i);
    if (!match) return acc;
    return Math.max(acc, Number(match[1]));
  }, 1000);
  return `TG${maxNum + 1}`;
}

export function advanceOrderStage(
  order: TailoringOrder,
  nextStage: OrderStageId,
  note: string,
  timestampLabel: string
): TailoringOrder {
  const currentIdx = getStageIndex(order.currentStage);
  const nextIdx = getStageIndex(nextStage);
  if (nextIdx <= currentIdx) {
    return order;
  }

  return {
    ...order,
    currentStage: nextStage,
    paymentStatus:
      nextStage === 'delivered' && order.paymentStatus === 'Pending COD'
        ? 'Paid'
        : order.paymentStatus,
    stageHistory: [
      ...order.stageHistory,
      {
        stage: nextStage,
        timestamp: timestampLabel,
        note,
      },
    ],
  };
}

export interface PlatformFinancialSummary {
  totalGrossVolume: number;
  totalTailorPayouts: number;
  totalDeliveryPayouts: number;
  totalPlatformCommission: number;
  activeOrderCount: number;
  deliveredOrderCount: number;
}

export function calculateCommissionMetrics(orders: TailoringOrder[]): PlatformFinancialSummary {
  return orders.reduce<PlatformFinancialSummary>(
    (acc, order) => {
      if (order.paymentStatus === 'Refunded') {
        return acc;
      }
      acc.totalGrossVolume += order.pricing.totalAmount;
      acc.totalTailorPayouts += order.pricing.tailorPayout;
      acc.totalDeliveryPayouts += order.pricing.deliveryPayout;
      acc.totalPlatformCommission += order.pricing.platformCommission;
      if (order.currentStage === 'delivered') {
        acc.deliveredOrderCount += 1;
      } else {
        acc.activeOrderCount += 1;
      }
      return acc;
    },
    {
      totalGrossVolume: 0,
      totalTailorPayouts: 0,
      totalDeliveryPayouts: 0,
      totalPlatformCommission: 0,
      activeOrderCount: 0,
      deliveredOrderCount: 0,
    }
  );
}

export interface BlueprintProjection {
  perOrderStitching: number;
  perOrderTailorPayout: number;
  perOrderPlatformCommission: number;
  monthlyGrossRevenue: number;
  monthlyPlatformNetMargin: number;
  recommendedInitialTailors: number;
  recommendedDeliveryPartners: number;
  recommendedTimelineWeeks: number;
}

export function calculateBlueprintProjection(
  plan: BusinessRequirementsPlan
): BlueprintProjection {
  const perOrderStitching = Math.max(250, plan.averageStitchingFee);
  const commissionRate = Math.max(10, Math.min(50, plan.commissionPercent)) / 100;
  const perOrderPlatformCommission = Math.round(perOrderStitching * commissionRate);
  const perOrderTailorPayout = perOrderStitching - perOrderPlatformCommission;

  const logisticsPerOrder = PICKUP_FEE_INR + DELIVERY_FEE_INR;
  const monthlyOrders = Math.max(30, plan.monthlyOrderTarget);
  const monthlyGrossRevenue = monthlyOrders * (perOrderStitching + logisticsPerOrder);
  const logisticsNetPerOrder = 15;
  const monthlyPlatformNetMargin =
    monthlyOrders * (perOrderPlatformCommission + logisticsNetPerOrder);

  const recommendedInitialTailors = Math.max(6, Math.ceil(monthlyOrders / 28));
  const deliveryMultiplier =
    plan.deliveryModel === 'Separate Pickup & Delivery Partners' ? 1.4 : 1;
  const recommendedDeliveryPartners = Math.max(
    4,
    Math.ceil((monthlyOrders / 60) * deliveryMultiplier)
  );

  let recommendedTimelineWeeks = 6;
  if (plan.platformScope === 'Website + Android App') recommendedTimelineWeeks = 10;
  if (plan.platformScope === 'Website + Android + iOS App') recommendedTimelineWeeks = 14;
  if (plan.launchScope === 'Across Uttar Pradesh') recommendedTimelineWeeks += 2;
  if (plan.launchScope === 'Pan-India Rollout') recommendedTimelineWeeks += 4;

  return {
    perOrderStitching,
    perOrderTailorPayout,
    perOrderPlatformCommission,
    monthlyGrossRevenue,
    monthlyPlatformNetMargin,
    recommendedInitialTailors,
    recommendedDeliveryPartners,
    recommendedTimelineWeeks,
  };
}

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export interface HomeSummaryStatsData {
  totalOrdersPlaced: number;
  activeOrders: number;
  deliveredOrders: number;
  averageTurnaroundDays: number;
}

export function estimateOrderTurnaroundDays(
  order: TailoringOrder,
  categories: GarmentCategory[]
): number {
  const createdDatePart = order.createdAt.split(',')[0]?.trim();
  const createdMs = createdDatePart ? Date.parse(createdDatePart) : Number.NaN;
  const expectedMs = order.expectedDeliveryDate ? Date.parse(order.expectedDeliveryDate) : Number.NaN;

  if (Number.isFinite(createdMs) && Number.isFinite(expectedMs)) {
    const diffDays = Math.round((expectedMs - createdMs) / 86_400_000);
    if (diffDays >= 1 && diffDays <= 30) {
      return diffDays;
    }
  }

  if (order.isExpress) {
    return 2;
  }

  const category = categories.find((c) => c.id === order.categoryId);
  return category?.turnaroundDays ?? 4;
}

export function calculateHomeSummaryStats(
  orders: TailoringOrder[],
  categories: GarmentCategory[]
): HomeSummaryStatsData {
  if (orders.length === 0) {
    return {
      totalOrdersPlaced: 0,
      activeOrders: 0,
      deliveredOrders: 0,
      averageTurnaroundDays: 0,
    };
  }

  let deliveredOrders = 0;
  let totalTurnaroundDays = 0;

  for (const order of orders) {
    if (order.currentStage === 'delivered') {
      deliveredOrders += 1;
    }
    totalTurnaroundDays += estimateOrderTurnaroundDays(order, categories);
  }

  const averageTurnaroundDays = Number((totalTurnaroundDays / orders.length).toFixed(1));

  return {
    totalOrdersPlaced: orders.length,
    activeOrders: orders.length - deliveredOrders,
    deliveredOrders,
    averageTurnaroundDays,
  };
}

export interface DailyOrderPoint {
  dateKey: string;
  label: string;
  fullDate: string;
  orders: number;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const DEFAULT_SERVICE_CITY = 'Ghaziabad';

export function formatOrderDateLabel(date: Date): string {
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatLiveStageTimestamp(date: Date = new Date()): string {
  const day = date.getDate();
  const month = SHORT_MONTHS[date.getMonth()];
  const rawHours = date.getHours();
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const hours12 = rawHours % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hours12}:${minutes} ${period}`;
}

export interface BookingContactDefaults {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupAddress: string;
  city: string;
  pincode: string;
  fitPreference: FitPreference;
  isFromSavedProfile: boolean;
}

export function resolveBookingContactDefaults(
  customerProfile?: {
    fullName?: string;
    phone?: string;
    email?: string;
    address?: string;
    city?: string;
    pincode?: string;
    fitPreference?: FitPreference;
  } | null,
  authUser?: {
    displayName?: string | null;
    email?: string | null;
  } | null
): BookingContactDefaults {
  const hasSavedProfile = Boolean(
    customerProfile &&
      (customerProfile.fullName?.trim() ||
        customerProfile.phone?.trim() ||
        customerProfile.address?.trim())
  );

  return {
    customerName:
      customerProfile?.fullName?.trim() || authUser?.displayName?.trim() || '',
    customerPhone: customerProfile?.phone?.trim() || '',
    customerEmail:
      customerProfile?.email?.trim() || authUser?.email?.trim() || '',
    pickupAddress: customerProfile?.address?.trim() || '',
    city: customerProfile?.city?.trim() || DEFAULT_SERVICE_CITY,
    pincode: customerProfile?.pincode?.trim() || '',
    fitPreference: customerProfile?.fitPreference || 'Tailored',
    isFromSavedProfile: hasSavedProfile,
  };
}

export const TAILERGRAM_WHATSAPP_NUMBER = '919627031550';

function buildWhatsappDirectUrl(message: string): string {
  return `https://wa.me/${TAILERGRAM_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsappOrderUrl(
  order: TailoringOrder,
  mode: 'share' | 'support' = 'share'
): string {
  const stageMeta = getStageMeta(order.currentStage);
  const itemText = `${order.garmentName}${order.quantity > 1 ? ` x ${order.quantity}` : ''}`;

  if (mode === 'support') {
    const supportMsg = [
      `Hello Tailergram Studio! I need fitting / alteration help for Order #${order.id}.`,
      `Garment: ${itemText}`,
      `Current Stage: Step ${stageMeta.stepNumber}/9 (${stageMeta.label})`,
      `Customer: ${order.customerName} (${order.city})`,
      `Please help me schedule or clarify my fitting adjustment.`,
    ].join('\n');
    return buildWhatsappDirectUrl(supportMsg);
  }

  const shareMsg = [
    `Hello Tailergram! Sharing my stitching order details:`,
    `Order ID: #${order.id}`,
    `Garment: ${itemText}`,
    `Status: Step ${stageMeta.stepNumber}/9 (${stageMeta.label})`,
    `Total Payable: ${formatINR(order.pricing.totalAmount)} (${order.paymentMethod})`,
    `Pickup Window: ${order.pickupSlot} · City: ${order.city}`,
    `Est. Delivery: ${order.expectedDeliveryDate}`,
  ].join('\n');
  return buildWhatsappDirectUrl(shareMsg);
}

export function buildWhatsappBookingInquiryUrl(input: {
  garmentSummary: string;
  totalInr: number;
  city: string;
  stitchMode: StitchMode;
  isExpress: boolean;
}): string {
  const modeLabel =
    input.stitchMode === 'like_old_clothes'
      ? 'Stitch Like Old Clothes (Reference Sample)'
      : 'Stitch New Clothes';
  const msg = [
    `Hello Tailergram! I have a quick question before confirming my doorstep pickup:`,
    `Outfit: ${input.garmentSummary}`,
    `Mode: ${modeLabel}${input.isExpress ? ' · 48h Express' : ''}`,
    `Estimated Total: ${formatINR(input.totalInr)}`,
    `City: ${input.city.trim() || DEFAULT_SERVICE_CITY}`,
  ].join('\n');
  return buildWhatsappDirectUrl(msg);
}

export function buildWhatsappBundleInquiryUrl(
  items: SelectedCostumeItem[],
  subtotalInr: number
): string {
  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.name} (Size: ${item.size}, ${
        item.fabricSource === 'tailergram_fabric' ? 'With Fabric' : 'Own Cloth'
      })`
  );
  const msg = [
    `Hello Tailergram! I selected ${items.length} ${
      items.length === 1 ? 'costume' : 'costumes'
    } from your catalogue:`,
    ...lines,
    `Estimated Subtotal: ${formatINR(subtotalInr)} (+₹90 pickup & delivery)`,
    `Please confirm fabric availability & pickup slot in Ghaziabad / NCR.`,
  ].join('\n');
  return buildWhatsappDirectUrl(msg);
}

export function parseOrderCreatedDate(createdAt: string): Date | null {
  const datePart = createdAt.split(',')[0]?.trim();
  if (!datePart) return null;
  const parsed = Date.parse(datePart);
  if (!Number.isFinite(parsed)) return null;
  const d = new Date(parsed);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildLast7DaysOrderSeries(
  orders: TailoringOrder[],
  referenceDate?: Date
): DailyOrderPoint[] {
  let anchor: Date;
  if (referenceDate) {
    anchor = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    );
  } else {
    const parsedDates = orders
      .map((o) => parseOrderCreatedDate(o.createdAt))
      .filter((d): d is Date => d !== null);
    if (parsedDates.length > 0) {
      const latestMs = Math.max(...parsedDates.map((d) => d.getTime()));
      anchor = new Date(latestMs);
    } else {
      const now = new Date();
      anchor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }
  }

  const countsByKey = new Map<string, number>();
  for (const order of orders) {
    const parsed = parseOrderCreatedDate(order.createdAt);
    if (!parsed) continue;
    const key = toDateKey(parsed);
    countsByKey.set(key, (countsByKey.get(key) ?? 0) + 1);
  }

  const series: DailyOrderPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - offset);
    const dateKey = toDateKey(day);
    series.push({
      dateKey,
      label: `${day.getDate()} ${SHORT_MONTHS[day.getMonth()]}`,
      fullDate: formatOrderDateLabel(day),
      orders: countsByKey.get(dateKey) ?? 0,
    });
  }

  return series;
}

export type OrderStatusFilter = 'recent' | 'in_progress' | 'completed';

function getOrderRecencyScore(order: TailoringOrder): number {
  const fullParsed = Date.parse(order.createdAt);
  if (Number.isFinite(fullParsed)) {
    return fullParsed;
  }
  const dateOnly = parseOrderCreatedDate(order.createdAt);
  if (dateOnly) {
    return dateOnly.getTime();
  }
  return 0;
}

function getOrderNumericId(orderId: string): number {
  const match = orderId.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

export function filterOrdersByStatus(
  orders: TailoringOrder[],
  filter: OrderStatusFilter
): TailoringOrder[] {
  const filtered = orders.filter((order) => {
    if (filter === 'in_progress') {
      return order.currentStage !== 'delivered';
    }
    if (filter === 'completed') {
      return order.currentStage === 'delivered';
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    const timeDiff = getOrderRecencyScore(b) - getOrderRecencyScore(a);
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return getOrderNumericId(b.id) - getOrderNumericId(a.id);
  });
}

export interface RoleRegistrationInput {
  role: 'customer' | 'delivery' | 'tailor';
  fullName: string;
  phone: string;
  email: string;
  city: string;
  address?: string;
  pincode?: string;
  fitPreference?: 'Tailored' | 'Regular' | 'Relaxed';
  zone?: string;
  roleType?: 'Pickup Specialist' | 'Delivery Specialist' | 'Both Pickup & Delivery';
  vehicle?: string;
  workMode?: 'Home Studio' | 'Workshop' | 'Home & Workshop';
  experienceYears?: number | string;
  specialtiesText?: string;
}

export interface RoleRegistrationValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  sanitizedSpecialties: string[];
  parsedExperienceYears: number;
}

// Synchronized verbatim with firebase-blueprint.json RoleProfile constraints
export const PROFILE_PHONE_PATTERN = /^[0-9+\-\s]{10,20}$/;
export const PROFILE_PINCODE_PATTERN = /^[0-9]{6}$/;

export function validateRoleRegistration(
  input: RoleRegistrationInput
): RoleRegistrationValidationResult {
  const errors: Record<string, string> = {};

  const fullName = input.fullName.trim();
  if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Enter a full name or studio name (2–100 characters).';
  }

  const phone = input.phone.trim();
  if (!PROFILE_PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid mobile number (10–20 digits/characters).';
  }

  const email = input.email.trim();
  if (email.length < 3 || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  const city = input.city.trim();
  if (city.length < 2 || city.length > 80) {
    errors.city = 'Enter your city (2–80 characters).';
  }

  let sanitizedSpecialties: string[] = [];
  let parsedExperienceYears = 0;

  if (input.role === 'customer') {
    const address = (input.address ?? '').trim();
    if (address.length < 5 || address.length > 260) {
      errors.address = 'Enter your doorstep pickup address (5–260 characters).';
    }
    const pincode = (input.pincode ?? '').trim();
    if (!PROFILE_PINCODE_PATTERN.test(pincode)) {
      errors.pincode = 'Enter a valid 6-digit pincode.';
    }
  } else if (input.role === 'delivery') {
    const zone = (input.zone ?? '').trim();
    if (zone.length < 2 || zone.length > 120) {
      errors.zone = 'Enter your delivery service zone (2–120 characters).';
    }
    const vehicle = (input.vehicle ?? '').trim();
    if (vehicle.length < 2 || vehicle.length > 120) {
      errors.vehicle = 'Enter your vehicle model and registration number.';
    }
  } else if (input.role === 'tailor') {
    const rawYears = Number(input.experienceYears);
    if (!Number.isFinite(rawYears) || rawYears < 0 || rawYears > 70) {
      errors.experienceYears = 'Enter years of tailoring experience (0–70).';
    } else {
      parsedExperienceYears = Math.round(rawYears);
    }

    sanitizedSpecialties = (input.specialtiesText ?? '')
      .split(',')
      .map((s) => s.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 10);

    if (sanitizedSpecialties.length === 0) {
      errors.specialtiesText = 'List at least one stitching specialty (e.g., Bespoke Shirts, Blouses).';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitizedSpecialties,
    parsedExperienceYears,
  };
}

export function getRegisteredProfilesList<T extends { role: 'customer' | 'delivery' | 'tailor' }>(
  profilesMap: Partial<Record<'customer' | 'delivery' | 'tailor', T>>
): T[] {
  const order: ('customer' | 'delivery' | 'tailor')[] = ['customer', 'delivery', 'tailor'];
  const list: T[] = [];
  for (const role of order) {
    const item = profilesMap[role];
    if (item) {
      list.push(item);
    }
  }
  return list;
}

export type GarmentAudienceFilter = 'All' | GarmentAudience;

export const GARMENT_AUDIENCE_TABS: GarmentAudienceFilter[] = [
  'All',
  'Kids & Family',
  'Groom & Bridal',
  'Men',
  'Women',
  'Readymade & Fit',
];

export function filterGarmentCategories(
  categories: GarmentCategory[],
  audience: GarmentAudienceFilter,
  searchQuery = ''
): GarmentCategory[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return categories.filter((cat) => {
    if (audience !== 'All' && cat.audience !== audience) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      cat.name,
      cat.audience,
      cat.summary,
      cat.fabricNote ?? '',
      cat.defaultDesignStyle ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function mergeCategoriesWithSeed(
  savedCategories: GarmentCategory[] | undefined,
  seedCategories: GarmentCategory[]
): GarmentCategory[] {
  if (!Array.isArray(savedCategories) || savedCategories.length === 0) {
    return seedCategories;
  }
  const savedById = new Map(savedCategories.map((cat) => [cat.id, cat]));
  const merged = seedCategories.map((seedCat) => {
    const existing = savedById.get(seedCat.id);
    if (!existing) return seedCat;
    return {
      ...seedCat,
      stitchingPrice:
        typeof existing.stitchingPrice === 'number' && existing.stitchingPrice > 0
          ? existing.stitchingPrice
          : seedCat.stitchingPrice,
      fabricAddonPrice:
        typeof existing.fabricAddonPrice === 'number' && existing.fabricAddonPrice > 0
          ? existing.fabricAddonPrice
          : seedCat.fabricAddonPrice,
    };
  });

  const seedIds = new Set(seedCategories.map((c) => c.id));
  for (const extra of savedCategories) {
    if (!seedIds.has(extra.id)) {
      merged.push(extra);
    }
  }
  return merged;
}

export interface CalculateMultiCostumePricingInput {
  items: SelectedCostumeItem[];
  isExpress: boolean;
  couponCode?: string;
  coupons: Coupon[];
  platformCommissionPercent?: number;
}

export function calculateMultiCostumePricing(
  input: CalculateMultiCostumePricingInput
): {
  pricing: PricingBreakdown;
  appliedCoupon: Coupon | null;
  couponError: string | null;
} {
  const commissionRate = Math.max(10, Math.min(50, input.platformCommissionPercent ?? 30)) / 100;
  const count = Math.max(1, input.items.length);

  let stitchingCharge = 0;
  let fabricCharge = 0;
  for (const item of input.items) {
    stitchingCharge += item.stitchingPrice;
    if (item.fabricSource === 'tailergram_fabric') {
      fabricCharge += item.fabricAddonPrice;
    }
  }

  const pickupCharge = PICKUP_FEE_INR;
  const deliveryCharge = DELIVERY_FEE_INR;
  const expressCharge = input.isExpress ? EXPRESS_SURCHARGE_PER_ITEM_INR * count : 0;

  const subtotalBeforeDiscount =
    stitchingCharge + fabricCharge + pickupCharge + deliveryCharge + expressCharge;

  let appliedCoupon: Coupon | null = null;
  let couponError: string | null = null;
  let discountAmount = 0;

  const normalizedCode = (input.couponCode ?? '').trim().toUpperCase();
  if (normalizedCode) {
    const match = input.coupons.find(
      (c) => c.code.toUpperCase() === normalizedCode && c.active
    );
    if (!match) {
      couponError = `Coupon "${normalizedCode}" is not active or not recognized.`;
    } else if (subtotalBeforeDiscount < match.minOrder) {
      couponError = `Minimum order of ₹${match.minOrder} required for ${match.code}.`;
    } else {
      appliedCoupon = match;
      if (match.type === 'flat') {
        discountAmount = Math.min(match.value, subtotalBeforeDiscount);
      } else {
        discountAmount = Math.round((stitchingCharge * match.value) / 100);
      }
    }
  }

  const totalAmount = Math.max(0, subtotalBeforeDiscount - discountAmount);
  const tailorPayout = Math.round(stitchingCharge * (1 - commissionRate));
  const deliveryPayout = Math.round((pickupCharge + deliveryCharge) * 0.78);
  const platformCommission = Math.max(
    0,
    stitchingCharge - tailorPayout + Math.round(fabricCharge * 0.2) + Math.round(expressCharge * 0.4)
  );

  return {
    pricing: {
      stitchingCharge,
      fabricCharge,
      pickupCharge,
      deliveryCharge,
      expressCharge,
      discountAmount,
      totalAmount,
      tailorPayout,
      platformCommission,
      deliveryPayout,
    },
    appliedCoupon,
    couponError,
  };
}

export interface TailorOrderEarningPoint {
  orderId: string;
  label: string;
  garmentName: string;
  stageLabel: string;
  stitchingCharge: number;
  tailorPayout: number;
  platformShare: number;
  statusBucket: 'Settled' | 'In Stitching' | 'Upcoming';
}

export interface TailorStatusSlice {
  name: 'Settled Payout' | 'In-Progress Craft' | 'Pending Pickup';
  value: number;
  orderCount: number;
  color: string;
}

export interface StudioTailorComparisonPoint {
  tailorId: string;
  shortName: string;
  fullName: string;
  tailorPayout: number;
  platformShare: number;
  orderCount: number;
}

export interface TailorEarningsBreakdown {
  totalTailorPayout: number;
  totalStitchingGross: number;
  totalPlatformShare: number;
  settledPayout: number;
  inProgressPayout: number;
  pendingPickupPayout: number;
  averagePerOrder: number;
  orderSeries: TailorOrderEarningPoint[];
  statusSlices: TailorStatusSlice[];
  studioComparison: StudioTailorComparisonPoint[];
}

const IN_CRAFT_STAGES: OrderStageId[] = [
  'cloth_picked_up',
  'tailor_assigned',
  'stitching',
  'quality_check',
  'ready_for_delivery',
  'out_for_delivery',
];

export function buildTailorEarningsBreakdown(
  orders: TailoringOrder[],
  tailors: { id: string; name: string; status: string }[],
  selectedTailorId?: string
): TailorEarningsBreakdown {
  const activeOrders = orders.filter((o) => o.paymentStatus !== 'Refunded');
  const assignedOrders = selectedTailorId
    ? activeOrders.filter((o) => o.tailorId === selectedTailorId)
    : activeOrders;

  let totalTailorPayout = 0;
  let totalStitchingGross = 0;
  let totalPlatformShare = 0;
  let settledPayout = 0;
  let inProgressPayout = 0;
  let pendingPickupPayout = 0;
  let settledCount = 0;
  let inProgressCount = 0;
  let pendingCount = 0;

  const orderSeries: TailorOrderEarningPoint[] = assignedOrders.map((order) => {
    const payout = order.pricing.tailorPayout;
    const stitching = order.pricing.stitchingCharge;
    const platformShare = Math.max(0, stitching - payout);
    const stageMeta = getStageMeta(order.currentStage);

    totalTailorPayout += payout;
    totalStitchingGross += stitching;
    totalPlatformShare += platformShare;

    let statusBucket: TailorOrderEarningPoint['statusBucket'] = 'Upcoming';
    if (order.currentStage === 'delivered') {
      statusBucket = 'Settled';
      settledPayout += payout;
      settledCount += 1;
    } else if (IN_CRAFT_STAGES.includes(order.currentStage)) {
      statusBucket = 'In Stitching';
      inProgressPayout += payout;
      inProgressCount += 1;
    } else {
      statusBucket = 'Upcoming';
      pendingPickupPayout += payout;
      pendingCount += 1;
    }

    return {
      orderId: order.id,
      label: `#${order.id}`,
      garmentName: order.garmentName,
      stageLabel: stageMeta.label,
      stitchingCharge: stitching,
      tailorPayout: payout,
      platformShare,
      statusBucket,
    };
  });

  const statusSlices: TailorStatusSlice[] = [
    {
      name: 'Settled Payout' as const,
      value: settledPayout,
      orderCount: settledCount,
      color: '#16423C',
    },
    {
      name: 'In-Progress Craft' as const,
      value: inProgressPayout,
      orderCount: inProgressCount,
      color: '#9A6B2F',
    },
    {
      name: 'Pending Pickup' as const,
      value: pendingPickupPayout,
      orderCount: pendingCount,
      color: '#B8AFA0',
    },
  ].filter((slice) => slice.value > 0);

  const approvedTailors = tailors.filter((t) => t.status === 'Approved');
  const studioComparison: StudioTailorComparisonPoint[] = approvedTailors.map((tailor) => {
    const tOrders = activeOrders.filter((o) => o.tailorId === tailor.id);
    const payout = tOrders.reduce((sum, o) => sum + o.pricing.tailorPayout, 0);
    const stitching = tOrders.reduce((sum, o) => sum + o.pricing.stitchingCharge, 0);
    const cleanedName = tailor.name.replace(/^Master\s+/i, '').trim();
    const words = cleanedName.split(/\s+/).filter(Boolean);
    let shortName = cleanedName;
    if (words.length >= 3 && words[1] === '&') {
      shortName = `${words[0]} & ${words[2]}`;
    } else if (words.length >= 2) {
      shortName = words[0].length <= 3 ? `${words[0]} ${words[1]}` : words[0];
    }
    return {
      tailorId: tailor.id,
      shortName,
      fullName: tailor.name,
      tailorPayout: payout,
      platformShare: Math.max(0, stitching - payout),
      orderCount: tOrders.length,
    };
  });

  return {
    totalTailorPayout,
    totalStitchingGross,
    totalPlatformShare,
    settledPayout,
    inProgressPayout,
    pendingPickupPayout,
    averagePerOrder:
      assignedOrders.length > 0 ? Math.round(totalTailorPayout / assignedOrders.length) : 0,
    orderSeries,
    statusSlices,
    studioComparison,
  };
}

export function convertInchesToCm(inches: number): number {
  if (!Number.isFinite(inches)) return 0;
  return Math.round(inches * 2.54 * 10) / 10;
}

export function formatMeasurementValue(inches: number, unit: 'in' | 'cm'): string {
  if (unit === 'cm') {
    const cm = convertInchesToCm(inches);
    return `${Number.isInteger(cm) ? cm : cm.toFixed(1)} cm`;
  }
  return `${Number.isInteger(inches) ? inches : inches.toFixed(1)} in`;
}

export function formatMeasurementRange(
  minInches: number,
  maxInches: number,
  unit: 'in' | 'cm'
): string {
  if (unit === 'cm') {
    const minCm = convertInchesToCm(minInches);
    const maxCm = convertInchesToCm(maxInches);
    return `${minCm.toFixed(1)} – ${maxCm.toFixed(1)} cm`;
  }
  return `${minInches} – ${maxInches} in`;
}

export function filterFaqItems<
  T extends { category: string; question: string; answer: string; highlightNote?: string },
>(items: T[], category: string, searchQuery = ''): T[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'All' && item.category !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      item.category,
      item.question,
      item.answer,
      item.highlightNote ?? '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export function buildWhatsappFaqInquiryUrl(topic?: string): string {
  const cleanTopic = topic?.trim();
  const msg = cleanTopic
    ? `Hello Tailergram Studio! I have a question regarding "${cleanTopic}". Please help me with doorstep tailoring details in Ghaziabad / Delhi NCR.`
    : `Hello Tailergram Studio! I checked your Measurement Guide & FAQs and have a quick tailoring question. Please assist me.`;
  return buildWhatsappDirectUrl(msg);
}

export const MASTER_ADMIN_DEFAULT_PIN = '2026';
export const TAILERGRAM_STUDIO_ORIGIN =
  'D-189, Gali No. 3, Rahul Vihar-I, Ghaziabad, Uttar Pradesh 201009';

export function isValidAdminPinFormat(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

export function verifyAdminPin(
  enteredPin: string,
  expectedPin: string = MASTER_ADMIN_DEFAULT_PIN
): boolean {
  const cleanEntered = enteredPin.trim();
  const cleanExpected = expectedPin.trim() || MASTER_ADMIN_DEFAULT_PIN;
  return cleanEntered.length >= 4 && cleanEntered === cleanExpected;
}

export function buildGoogleMapsRouteUrl(input: {
  address: string;
  city: string;
  pincode?: string;
  origin?: string;
}): string {
  const destinationParts = [
    input.address.trim(),
    input.city.trim(),
    input.pincode?.trim() || '',
  ].filter(Boolean);
  const destination = destinationParts.join(', ');
  const origin = input.origin?.trim() || TAILERGRAM_STUDIO_ORIGIN;
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    origin
  )}&destination=${encodeURIComponent(destination)}&travelmode=driving`;
}

export interface AdminRevenueBarPoint {
  orderId: string;
  label: string;
  garmentName: string;
  customerName: string;
  tailorPayout: number;
  platformCommission: number;
  deliveryPayout: number;
  totalAmount: number;
}

export interface AdminStageSlice {
  name: 'Pickup Pending' | 'At Tailor Studio' | 'Out for Delivery' | 'Delivered';
  value: number;
  color: string;
}

export interface AdminAnalyticsSummary {
  revenueSeries: AdminRevenueBarPoint[];
  stageSlices: AdminStageSlice[];
  totalNonRefundedOrders: number;
  codPendingTotal: number;
  prepaidTotal: number;
  averageOrderValue: number;
}

export function buildAdminAnalytics(orders: TailoringOrder[]): AdminAnalyticsSummary {
  const activeOrders = orders.filter((o) => o.paymentStatus !== 'Refunded');

  let pickupPending = 0;
  let atTailor = 0;
  let outForDelivery = 0;
  let delivered = 0;
  let codPendingTotal = 0;
  let prepaidTotal = 0;
  let totalRevenue = 0;

  const revenueSeries: AdminRevenueBarPoint[] = activeOrders.map((order) => {
    totalRevenue += order.pricing.totalAmount;
    if (order.paymentStatus === 'Pending COD') {
      codPendingTotal += order.pricing.totalAmount;
    } else {
      prepaidTotal += order.pricing.totalAmount;
    }

    if (order.currentStage === 'delivered') {
      delivered += 1;
    } else if (
      order.currentStage === 'ready_for_delivery' ||
      order.currentStage === 'out_for_delivery'
    ) {
      outForDelivery += 1;
    } else if (
      order.currentStage === 'cloth_picked_up' ||
      order.currentStage === 'tailor_assigned' ||
      order.currentStage === 'stitching' ||
      order.currentStage === 'quality_check'
    ) {
      atTailor += 1;
    } else {
      pickupPending += 1;
    }

    return {
      orderId: order.id,
      label: `#${order.id}`,
      garmentName: order.garmentName,
      customerName: order.customerName,
      tailorPayout: order.pricing.tailorPayout,
      platformCommission: order.pricing.platformCommission,
      deliveryPayout: order.pricing.deliveryPayout,
      totalAmount: order.pricing.totalAmount,
    };
  });

  const stageSlices: AdminStageSlice[] = [
    { name: 'Pickup Pending' as const, value: pickupPending, color: '#B8AFA0' },
    { name: 'At Tailor Studio' as const, value: atTailor, color: '#9A6B2F' },
    { name: 'Out for Delivery' as const, value: outForDelivery, color: '#2F6D63' },
    { name: 'Delivered' as const, value: delivered, color: '#16423C' },
  ].filter((slice) => slice.value > 0);

  return {
    revenueSeries,
    stageSlices,
    totalNonRefundedOrders: activeOrders.length,
    codPendingTotal,
    prepaidTotal,
    averageOrderValue:
      activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0,
  };
}

export interface DeliveryPartnerBarPoint {
  partnerId: string;
  shortName: string;
  fullName: string;
  zone: string;
  pickupsCompleted: number;
  deliveriesCompleted: number;
  activeQueue: number;
  earningsInr: number;
}

export interface DeliveryWorkloadSlice {
  name: 'Completed Trips' | 'Pending Pickups' | 'Pending Deliveries';
  value: number;
  color: string;
}

export interface DeliveryAnalyticsSummary {
  partnerComparison: DeliveryPartnerBarPoint[];
  selectedPartnerMix: DeliveryWorkloadSlice[];
  selectedTotalTrips: number;
  fleetTotalEarnings: number;
}

export function buildDeliveryPartnerAnalytics(
  orders: TailoringOrder[],
  partners: { id: string; name: string; zone: string; status: string }[],
  selectedPartnerId?: string
): DeliveryAnalyticsSummary {
  const approvedPartners = partners.filter((p) => p.status === 'Approved');
  let fleetTotalEarnings = 0;

  const partnerComparison: DeliveryPartnerBarPoint[] = approvedPartners.map((partner) => {
    const pickupsCompleted = orders.filter(
      (o) =>
        o.pickupPartnerId === partner.id &&
        o.currentStage !== 'order_placed' &&
        o.currentStage !== 'pickup_assigned'
    ).length;

    const deliveriesCompleted = orders.filter(
      (o) => o.deliveryPartnerId === partner.id && o.currentStage === 'delivered'
    ).length;

    const pendingPickups = orders.filter(
      (o) =>
        o.pickupPartnerId === partner.id &&
        (o.currentStage === 'order_placed' || o.currentStage === 'pickup_assigned')
    ).length;

    const pendingDeliveries = orders.filter(
      (o) =>
        o.deliveryPartnerId === partner.id &&
        (o.currentStage === 'ready_for_delivery' || o.currentStage === 'out_for_delivery')
    ).length;

    const earningsInr = (pickupsCompleted + deliveriesCompleted) * PICKUP_FEE_INR;
    fleetTotalEarnings += earningsInr;

    const shortName = partner.name.trim().split(/\s+/)[0] || partner.name;

    return {
      partnerId: partner.id,
      shortName,
      fullName: partner.name,
      zone: partner.zone,
      pickupsCompleted,
      deliveriesCompleted,
      activeQueue: pendingPickups + pendingDeliveries,
      earningsInr,
    };
  });

  const targetPartnerId = selectedPartnerId || approvedPartners[0]?.id;
  const selPickupsCompleted = orders.filter(
    (o) =>
      o.pickupPartnerId === targetPartnerId &&
      o.currentStage !== 'order_placed' &&
      o.currentStage !== 'pickup_assigned'
  ).length;
  const selDeliveriesCompleted = orders.filter(
    (o) => o.deliveryPartnerId === targetPartnerId && o.currentStage === 'delivered'
  ).length;
  const selPendingPickups = orders.filter(
    (o) =>
      o.pickupPartnerId === targetPartnerId &&
      (o.currentStage === 'order_placed' || o.currentStage === 'pickup_assigned')
  ).length;
  const selPendingDeliveries = orders.filter(
    (o) =>
      o.deliveryPartnerId === targetPartnerId &&
      (o.currentStage === 'ready_for_delivery' || o.currentStage === 'out_for_delivery')
  ).length;

  const completedTotal = selPickupsCompleted + selDeliveriesCompleted;
  const selectedPartnerMix: DeliveryWorkloadSlice[] = [
    { name: 'Completed Trips' as const, value: completedTotal, color: '#16423C' },
    { name: 'Pending Pickups' as const, value: selPendingPickups, color: '#9A6B2F' },
    { name: 'Pending Deliveries' as const, value: selPendingDeliveries, color: '#2F6D63' },
  ].filter((slice) => slice.value > 0);

  return {
    partnerComparison,
    selectedPartnerMix,
    selectedTotalTrips: completedTotal + selPendingPickups + selPendingDeliveries,
    fleetTotalEarnings,
  };
}





