import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SERVICE_CITY,
  MASTER_ADMIN_DEFAULT_PIN,
  ORDER_STAGES,
  TAILERGRAM_STUDIO_ORIGIN,
  TAILERGRAM_WHATSAPP_NUMBER,
  advanceOrderStage,
  buildAdminAnalytics,
  buildDeliveryPartnerAnalytics,
  buildGoogleMapsRouteUrl,
  buildLast7DaysOrderSeries,
  buildTailorEarningsBreakdown,
  buildWhatsappBookingInquiryUrl,
  buildWhatsappBundleInquiryUrl,
  buildWhatsappFaqInquiryUrl,
  buildWhatsappOrderUrl,
  calculateBlueprintProjection,
  calculateCommissionMetrics,
  calculateHomeSummaryStats,
  calculateMultiCostumePricing,
  calculateOrderPricing,
  convertInchesToCm,
  filterFaqItems,
  filterGarmentCategories,
  filterOrdersByStatus,
  formatLiveStageTimestamp,
  formatMeasurementRange,
  formatMeasurementValue,
  generateNextOrderCode,
  getRegisteredProfilesList,
  isValidAdminPinFormat,
  mergeCategoriesWithSeed,
  resolveBookingContactDefaults,
  validateBookingForm,
  validateRoleRegistration,
  verifyAdminPin,
} from './tailergramLogic';
import { MEASUREMENT_GUIDE_CATEGORIES, TAILERGRAM_FAQS } from '../data/measurementFaqData';
import type {
  BusinessRequirementsPlan,
  Coupon,
  GarmentCategory,
  TailoringOrder,
} from '../types/tailergram';

const shirtCategory: GarmentCategory = {
  id: 'shirt',
  name: 'Bespoke Dress Shirt',
  audience: 'Men',
  stitchingPrice: 500,
  fabricAddonPrice: 750,
  turnaroundDays: 4,
  summary: 'Custom collar, cuff, and tailored yoke.',
};

const sampleCoupons: Coupon[] = [
  {
    code: 'FIRST100',
    description: '₹100 off your first tailoring order',
    type: 'flat',
    value: 100,
    minOrder: 400,
    active: true,
  },
  {
    code: 'STITCH15',
    description: '15% off stitching charges',
    type: 'percent',
    value: 15,
    minOrder: 600,
    active: true,
  },
];

test('9-stage order pipeline matches complete Tailergram workflow', () => {
  assert.equal(ORDER_STAGES.length, 9);
  assert.equal(ORDER_STAGES[0].label, 'Order Placed');
  assert.equal(ORDER_STAGES[4].label, 'Stitching');
  assert.equal(ORDER_STAGES[8].label, 'Delivered');
});

test('pricing splits ₹500 shirt into ₹350 tailor payout and ₹150 platform commission at 30%', () => {
  const result = calculateOrderPricing({
    category: shirtCategory,
    quantity: 1,
    fabricSource: 'customer_fabric',
    isExpress: false,
    coupons: sampleCoupons,
    platformCommissionPercent: 30,
  });

  assert.equal(result.pricing.stitchingCharge, 500);
  assert.equal(result.pricing.tailorPayout, 350);
  assert.equal(result.pricing.platformCommission, 150);
  assert.equal(result.pricing.pickupCharge, 45);
  assert.equal(result.pricing.deliveryCharge, 45);
  assert.equal(result.pricing.totalAmount, 590);
});

test('coupon application validates minimum order and applies flat or percentage discounts', () => {
  const validFlat = calculateOrderPricing({
    category: shirtCategory,
    quantity: 1,
    fabricSource: 'customer_fabric',
    isExpress: false,
    couponCode: 'first100',
    coupons: sampleCoupons,
  });
  assert.equal(validFlat.couponError, null);
  assert.equal(validFlat.pricing.discountAmount, 100);
  assert.equal(validFlat.pricing.totalAmount, 490);

  const belowMin = calculateOrderPricing({
    category: shirtCategory,
    quantity: 1,
    fabricSource: 'customer_fabric',
    isExpress: false,
    couponCode: 'STITCH15',
    coupons: sampleCoupons,
  });
  assert.ok(belowMin.couponError?.includes('Minimum order'));
  assert.equal(belowMin.pricing.discountAmount, 0);

  const invalid = calculateOrderPricing({
    category: shirtCategory,
    quantity: 2,
    fabricSource: 'customer_fabric',
    isExpress: false,
    couponCode: 'NOPE',
    coupons: sampleCoupons,
  });
  assert.ok(invalid.couponError?.includes('not active'));
});

test('booking validation catches empty required fields and permits sample-based orders without manual chest/waist', () => {
  const invalidNew = validateBookingForm({
    stitchMode: 'new_clothes',
    customerName: '',
    customerPhone: '123',
    customerEmail: 'bad-email',
    pickupAddress: 'short',
    city: '',
    pincode: '12',
    categoryId: '',
    quantity: 1,
    expectedDeliveryDate: '',
    measurements: {
      height: '',
      shoulder: '',
      chest: '',
      waist: '',
      hip: '',
      sleeveLength: '',
      shirtLength: '',
      pantLength: '',
      fitPreference: 'Regular',
      additionalNotes: '',
    },
    useOldGarmentAsMeasurement: false,
  });
  assert.equal(invalidNew.isValid, false);
  assert.ok(invalidNew.errors.customerName);
  assert.ok(invalidNew.errors.customerPhone);
  assert.ok(invalidNew.errors.chest);

  const validOldSample = validateBookingForm({
    stitchMode: 'like_old_clothes',
    customerName: 'Ananya Verma',
    customerPhone: '9876543210',
    customerEmail: 'ananya@example.com',
    pickupAddress: 'B-42 Gomti Nagar Extension, Near CMS School',
    city: 'Lucknow',
    pincode: '226010',
    categoryId: 'shirt',
    quantity: 2,
    expectedDeliveryDate: '2026-12-10',
    measurements: {
      height: '',
      shoulder: '',
      chest: '',
      waist: '',
      hip: '',
      sleeveLength: '',
      shirtLength: '',
      pantLength: '',
      fitPreference: 'Tailored',
      additionalNotes: 'Match collar spread of blue sample shirt',
    },
    useOldGarmentAsMeasurement: true,
  });
  assert.equal(validOldSample.isValid, true);
  assert.deepEqual(validOldSample.errors, {});
});

test('order stage progression advances forward only and settles COD upon delivery', () => {
  const mockOrder = {
    id: 'TG1001',
    currentStage: 'out_for_delivery',
    paymentStatus: 'Pending COD',
    pricing: {
      stitchingCharge: 500,
      fabricCharge: 0,
      pickupCharge: 45,
      deliveryCharge: 45,
      expressCharge: 0,
      discountAmount: 0,
      totalAmount: 590,
      tailorPayout: 350,
      platformCommission: 150,
      deliveryPayout: 70,
    },
    stageHistory: [],
  } as unknown as TailoringOrder;

  const delivered = advanceOrderStage(
    mockOrder,
    'delivered',
    'Handed to customer with OTP',
    '1 Dec, 5:30 PM'
  );
  assert.equal(delivered.currentStage, 'delivered');
  assert.equal(delivered.paymentStatus, 'Paid');
  assert.equal(delivered.stageHistory.length, 1);

  const nextId = generateNextOrderCode([delivered]);
  assert.equal(nextId, 'TG1002');

  const summary = calculateCommissionMetrics([delivered]);
  assert.equal(summary.totalPlatformCommission, 150);
  assert.equal(summary.deliveredOrderCount, 1);
});

test('business blueprint projection calculates per-order margin and staffing recommendations', () => {
  const plan: BusinessRequirementsPlan = {
    websiteName: 'Tailergram',
    launchScope: 'Single City Pilot',
    launchCity: 'Lucknow',
    fabricModel: 'Both Options Available',
    tailorModel: 'Home & Workshop Hybrid',
    deliveryModel: 'Separate Pickup & Delivery Partners',
    paymentMethods: ['UPI', 'Cash on Delivery'],
    revenueModel: 'All Combined Channels',
    platformScope: 'Website First (MVP)',
    designStyle: 'Modern Atelier (Clean & Professional)',
    commissionPercent: 30,
    monthlyOrderTarget: 320,
    averageStitchingFee: 500,
    customFeaturesNote: 'WhatsApp updates and doorstep sample measurement',
  };

  const projection = calculateBlueprintProjection(plan);
  assert.equal(projection.perOrderTailorPayout, 350);
  assert.equal(projection.perOrderPlatformCommission, 150);
  assert.equal(projection.monthlyGrossRevenue, 320 * 590);
  assert.ok(projection.recommendedInitialTailors >= 12);
});

test('home summary stats calculate total orders placed and average turnaround time', () => {
  const emptyStats = calculateHomeSummaryStats([], [shirtCategory]);
  assert.equal(emptyStats.totalOrdersPlaced, 0);
  assert.equal(emptyStats.averageTurnaroundDays, 0);

  const sampleOrders = [
    {
      id: 'TG1001',
      createdAt: '29 Nov 2026, 10:15 AM',
      expectedDeliveryDate: '2026-12-04',
      categoryId: 'shirt',
      isExpress: false,
      currentStage: 'stitching',
    },
    {
      id: 'TG1002',
      createdAt: '30 Nov 2026, 2:00 PM',
      expectedDeliveryDate: '2026-12-02',
      categoryId: 'shirt',
      isExpress: true,
      currentStage: 'delivered',
    },
  ] as unknown as TailoringOrder[];

  const stats = calculateHomeSummaryStats(sampleOrders, [shirtCategory]);
  assert.equal(stats.totalOrdersPlaced, 2);
  assert.equal(stats.deliveredOrders, 1);
  assert.equal(stats.activeOrders, 1);
  assert.equal(stats.averageTurnaroundDays, 3.5);
});

test('7-day order series buckets orders accurately across consecutive days', () => {
  const mockOrders = [
    { id: 'TG1001', createdAt: '8 Dec 2026, 9:00 AM' },
    { id: 'TG1002', createdAt: '8 Dec 2026, 4:00 PM' },
    { id: 'TG1003', createdAt: '5 Dec 2026, 2:00 PM' },
    { id: 'TG1004', createdAt: '1 Nov 2026, 11:00 AM' },
  ] as unknown as TailoringOrder[];

  const series = buildLast7DaysOrderSeries(mockOrders, new Date(2026, 11, 8));
  assert.equal(series.length, 7);
  assert.equal(series[0].label, '2 Dec');
  assert.equal(series[6].label, '8 Dec');
  assert.equal(series[6].orders, 2);
  assert.equal(series[3].label, '5 Dec');
  assert.equal(series[3].orders, 1);
  const totalInWindow = series.reduce((sum, pt) => sum + pt.orders, 0);
  assert.equal(totalInWindow, 3);
});

test('filterOrdersByStatus filters by Recent, In Progress, and Completed sorted newest first', () => {
  const mockOrders = [
    {
      id: 'TG1001',
      createdAt: '7 Dec 2026, 10:15 AM',
      currentStage: 'stitching',
    },
    {
      id: 'TG1002',
      createdAt: '8 Dec 2026, 2:30 PM',
      currentStage: 'pickup_assigned',
    },
    {
      id: 'TG1003',
      createdAt: '5 Dec 2026, 6:10 PM',
      currentStage: 'out_for_delivery',
    },
    {
      id: 'TG1004',
      createdAt: '3 Dec 2026, 11:20 AM',
      currentStage: 'delivered',
    },
  ] as unknown as TailoringOrder[];

  const recent = filterOrdersByStatus(mockOrders, 'recent');
  assert.deepEqual(
    recent.map((o) => o.id),
    ['TG1002', 'TG1001', 'TG1003', 'TG1004']
  );

  const inProgress = filterOrdersByStatus(mockOrders, 'in_progress');
  assert.deepEqual(
    inProgress.map((o) => o.id),
    ['TG1002', 'TG1001', 'TG1003']
  );

  const completed = filterOrdersByStatus(mockOrders, 'completed');
  assert.deepEqual(
    completed.map((o) => o.id),
    ['TG1004']
  );
});

test('validateRoleRegistration validates customer, delivery person, and tailor profiles against blueprint constraints', () => {
  const validCustomer = validateRoleRegistration({
    role: 'customer',
    fullName: 'Ananya Sharma',
    phone: '9876543210',
    email: 'ananya@example.com',
    city: 'Lucknow',
    address: 'B-14 Vibhuti Khand, Gomti Nagar',
    pincode: '226010',
    fitPreference: 'Tailored',
  });
  assert.equal(validCustomer.isValid, true);

  const badPincodeCustomer = validateRoleRegistration({
    role: 'customer',
    fullName: 'Ananya Sharma',
    phone: '9876543210',
    email: 'ananya@example.com',
    city: 'Lucknow',
    address: 'B-14 Vibhuti Khand',
    pincode: '2260',
  });
  assert.equal(badPincodeCustomer.isValid, false);
  assert.ok(badPincodeCustomer.errors.pincode);

  const validDelivery = validateRoleRegistration({
    role: 'delivery',
    fullName: 'Deepak Yadav',
    phone: '+91 96510 77812',
    email: 'deepak@example.com',
    city: 'Lucknow',
    zone: 'Hazratganj & Aliganj',
    roleType: 'Both Pickup & Delivery',
    vehicle: 'Electric Scooter · UP32 MK 4421',
  });
  assert.equal(validDelivery.isValid, true);

  const validTailor = validateRoleRegistration({
    role: 'tailor',
    fullName: 'Master Arif Studio',
    phone: '9839011223',
    email: 'arif@example.com',
    city: 'Lucknow',
    workMode: 'Workshop',
    experienceYears: 12,
    specialtiesText: 'Bespoke Shirts, Bridal Blouses, Suits',
  });
  assert.equal(validTailor.isValid, true);
  assert.equal(validTailor.parsedExperienceYears, 12);
  assert.deepEqual(validTailor.sanitizedSpecialties, [
    'Bespoke Shirts',
    'Bridal Blouses',
    'Suits',
  ]);

  const ordered = getRegisteredProfilesList({
    tailor: { role: 'tailor' },
    customer: { role: 'customer' },
  });
  assert.deepEqual(
    ordered.map((p) => p.role),
    ['customer', 'tailor']
  );
});

test('filterGarmentCategories filters across all audiences and search queries', () => {
  const catalog: GarmentCategory[] = [
    shirtCategory,
    {
      id: 'salwar_suit',
      name: 'Chanderi Salwar Suit & Dupatta',
      audience: 'Women',
      stitchingPrice: 1250,
      fabricAddonPrice: 1650,
      turnaroundDays: 5,
      summary: 'Straight kameez with mulmul lining.',
      fabricNote: 'Chanderi Cotton-Silk',
    },
    {
      id: 'kids_festive',
      name: 'Kids Festive Kurta & Frock Set',
      audience: 'Kids & Family',
      stitchingPrice: 650,
      fabricAddonPrice: 800,
      turnaroundDays: 4,
      summary: 'Soft cotton lining with growth margin.',
      fabricNote: 'Organic Cotton',
    },
  ];

  assert.equal(filterGarmentCategories(catalog, 'All').length, 3);
  assert.deepEqual(
    filterGarmentCategories(catalog, 'Women').map((c) => c.id),
    ['salwar_suit']
  );
  assert.deepEqual(
    filterGarmentCategories(catalog, 'Kids & Family').map((c) => c.id),
    ['kids_festive']
  );
  assert.deepEqual(
    filterGarmentCategories(catalog, 'All', 'chanderi').map((c) => c.id),
    ['salwar_suit']
  );
  assert.equal(filterGarmentCategories(catalog, 'Men', 'chanderi').length, 0);
});

test('mergeCategoriesWithSeed preserves saved prices while adding new readymade categories and images', () => {
  const oldSaved: GarmentCategory[] = [
    {
      ...shirtCategory,
      stitchingPrice: 575,
      imageUrl: undefined,
    },
  ];
  const seed: GarmentCategory[] = [
    {
      ...shirtCategory,
      imageUrl: '/src/assets/images/garment_mens_tailoring.jpg',
      fabricNote: 'Egyptian Cotton',
    },
    {
      id: 'kids_festive',
      name: 'Kids Festive Kurta & Frock Set',
      audience: 'Kids & Family',
      stitchingPrice: 650,
      fabricAddonPrice: 800,
      turnaroundDays: 4,
      summary: 'Soft cotton lining.',
    },
  ];

  const merged = mergeCategoriesWithSeed(oldSaved, seed);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].stitchingPrice, 575);
  assert.equal(merged[0].imageUrl, '/src/assets/images/garment_mens_tailoring.jpg');
  assert.equal(merged[1].id, 'kids_festive');
});

test('calculateMultiCostumePricing sums 3-4 costumes across Kids Uniform, Groom, and Bridal with single pickup/delivery', () => {
  const result = calculateMultiCostumePricing({
    items: [
      {
        categoryId: 'kids_uniform',
        name: 'Kids School Uniform Set',
        audience: 'Kids & Family',
        size: '7–9 Y',
        fabricSource: 'tailergram_fabric',
        stitchingPrice: 550,
        fabricAddonPrice: 700,
        designStyle: 'Button-down uniform shirt & navy trousers',
      },
      {
        categoryId: 'sherwani',
        name: 'Groom Royal Embroidered Sherwani',
        audience: 'Groom & Bridal',
        size: '40',
        fabricSource: 'tailergram_fabric',
        stitchingPrice: 4500,
        fabricAddonPrice: 5800,
        designStyle: 'Ivory jacquard sherwani & velvet stole',
      },
      {
        categoryId: 'lehenga',
        name: 'Bridal Crimson Zardozi Lehenga',
        audience: 'Groom & Bridal',
        size: 'M',
        fabricSource: 'customer_fabric',
        stitchingPrice: 3800,
        fabricAddonPrice: 5400,
        designStyle: '16-panel bridal lehenga & velvet choli',
      },
    ],
    isExpress: false,
    couponCode: 'FIRST100',
    coupons: sampleCoupons,
    platformCommissionPercent: 30,
  });

  assert.equal(result.pricing.stitchingCharge, 550 + 4500 + 3800);
  assert.equal(result.pricing.fabricCharge, 700 + 5800);
  assert.equal(result.pricing.pickupCharge, 45);
  assert.equal(result.pricing.deliveryCharge, 45);
  assert.equal(result.pricing.discountAmount, 100);
  assert.equal(result.pricing.totalAmount, 8850 + 6500 + 90 - 100);
});

test('buildTailorEarningsBreakdown buckets settled, in-progress, and studio comparison excluding refunded orders', () => {
  const mockOrders = [
    {
      id: 'TG1001',
      tailorId: 'TLR-01',
      garmentName: 'Bespoke Dress Shirt',
      currentStage: 'stitching',
      paymentStatus: 'Paid',
      pricing: { stitchingCharge: 1000, tailorPayout: 700, platformCommission: 300 },
    },
    {
      id: 'TG1004',
      tailorId: 'TLR-01',
      garmentName: 'Exact-Fit Garment Replica',
      currentStage: 'delivered',
      paymentStatus: 'Paid',
      pricing: { stitchingCharge: 600, tailorPayout: 420, platformCommission: 180 },
    },
    {
      id: 'TG1005',
      tailorId: 'TLR-01',
      garmentName: 'Refunded Test Shirt',
      currentStage: 'order_placed',
      paymentStatus: 'Refunded',
      pricing: { stitchingCharge: 500, tailorPayout: 350, platformCommission: 150 },
    },
    {
      id: 'TG1002',
      tailorId: 'TLR-02',
      garmentName: 'Designer Silk Blouse',
      currentStage: 'pickup_assigned',
      paymentStatus: 'Pending COD',
      pricing: { stitchingCharge: 950, tailorPayout: 665, platformCommission: 285 },
    },
  ] as unknown as TailoringOrder[];

  const mockTailors = [
    { id: 'TLR-01', name: 'Master Rajeshwar Sharma', status: 'Approved' },
    { id: 'TLR-02', name: 'Meenakshi Boutique Studio', status: 'Approved' },
    { id: 'TLR-03', name: 'Imran & Sons Atelier', status: 'Approved' },
    { id: 'TLR-04', name: 'Pending Tailor', status: 'Pending' },
  ];

  const breakdown = buildTailorEarningsBreakdown(mockOrders, mockTailors, 'TLR-01');
  assert.equal(breakdown.totalTailorPayout, 1120);
  assert.equal(breakdown.settledPayout, 420);
  assert.equal(breakdown.inProgressPayout, 700);
  assert.equal(breakdown.pendingPickupPayout, 0);
  assert.equal(breakdown.averagePerOrder, 560);
  assert.equal(breakdown.orderSeries.length, 2);
  assert.equal(breakdown.statusSlices.length, 2);
  assert.equal(breakdown.studioComparison.length, 3);
  assert.equal(breakdown.studioComparison[0].tailorPayout, 1120);
  assert.equal(breakdown.studioComparison[0].shortName, 'Rajeshwar');
  assert.equal(breakdown.studioComparison[1].tailorPayout, 665);
  assert.equal(breakdown.studioComparison[1].shortName, 'Meenakshi');
  assert.equal(breakdown.studioComparison[2].shortName, 'Imran & Sons');
});

test('formatLiveStageTimestamp formats AM/PM live timestamps cleanly with zero-padded minutes', () => {
  assert.equal(
    formatLiveStageTimestamp(new Date(2026, 11, 11, 7, 5)),
    '11 Dec, 7:05 AM'
  );
  assert.equal(
    formatLiveStageTimestamp(new Date(2026, 11, 11, 12, 0)),
    '11 Dec, 12:00 PM'
  );
  assert.equal(
    formatLiveStageTimestamp(new Date(2026, 11, 11, 19, 42)),
    '11 Dec, 7:42 PM'
  );
});

test('resolveBookingContactDefaults prioritizes saved customer profile and falls back to Ghaziabad & authUser', () => {
  const fromSaved = resolveBookingContactDefaults(
    {
      fullName: 'Ravi Karan',
      phone: '9627031550',
      email: 'ravi@example.com',
      address: 'D-189, Gali No. 3, Rahul Vihar-I',
      city: 'Ghaziabad',
      pincode: '201009',
      fitPreference: 'Regular',
    },
    { displayName: 'Google User', email: 'google@example.com' }
  );

  assert.equal(fromSaved.isFromSavedProfile, true);
  assert.equal(fromSaved.customerName, 'Ravi Karan');
  assert.equal(fromSaved.customerPhone, '9627031550');
  assert.equal(fromSaved.pickupAddress, 'D-189, Gali No. 3, Rahul Vihar-I');
  assert.equal(fromSaved.city, 'Ghaziabad');
  assert.equal(fromSaved.pincode, '201009');
  assert.equal(fromSaved.fitPreference, 'Regular');

  const fromAuthOnly = resolveBookingContactDefaults(null, {
    displayName: 'Ananya Verma',
    email: 'ananya@example.com',
  });
  assert.equal(fromAuthOnly.isFromSavedProfile, false);
  assert.equal(fromAuthOnly.customerName, 'Ananya Verma');
  assert.equal(fromAuthOnly.customerEmail, 'ananya@example.com');
  assert.equal(fromAuthOnly.city, DEFAULT_SERVICE_CITY);

  const anonymous = resolveBookingContactDefaults(null, null);
  assert.equal(anonymous.isFromSavedProfile, false);
  assert.equal(anonymous.city, 'Ghaziabad');
  assert.equal(anonymous.customerName, '');
});

test('WhatsApp URL builders target Tailergram number with pre-filled order, support, booking, and bundle context', () => {
  const sampleOrder = {
    id: 'TG1001',
    garmentName: 'Bespoke Dress Shirt',
    quantity: 2,
    currentStage: 'stitching',
    customerName: 'Rohan Malhotra',
    city: 'Ghaziabad',
    pickupSlot: '11:00 AM – 1:00 PM',
    expectedDeliveryDate: '2026-12-12',
    paymentMethod: 'UPI',
    pricing: { totalAmount: 990 },
  } as unknown as TailoringOrder;

  const shareUrl = buildWhatsappOrderUrl(sampleOrder, 'share');
  assert.ok(shareUrl.startsWith(`https://wa.me/${TAILERGRAM_WHATSAPP_NUMBER}?text=`));
  const decodedShare = decodeURIComponent(shareUrl.split('?text=')[1]);
  assert.ok(decodedShare.includes('#TG1001'));
  assert.ok(decodedShare.includes('Bespoke Dress Shirt x 2'));
  assert.ok(decodedShare.includes('Step 5/9 (Stitching)'));
  assert.ok(decodedShare.includes('Ghaziabad'));

  const supportUrl = buildWhatsappOrderUrl(sampleOrder, 'support');
  const decodedSupport = decodeURIComponent(supportUrl.split('?text=')[1]);
  assert.ok(decodedSupport.includes('fitting / alteration help'));
  assert.ok(decodedSupport.includes('#TG1001'));

  const bookingUrl = buildWhatsappBookingInquiryUrl({
    garmentSummary: 'Groom Royal Embroidered Sherwani (40)',
    totalInr: 10390,
    city: 'Ghaziabad',
    stitchMode: 'new_clothes',
    isExpress: true,
  });
  const decodedBooking = decodeURIComponent(bookingUrl.split('?text=')[1]);
  assert.ok(decodedBooking.includes('Groom Royal Embroidered Sherwani'));
  assert.ok(decodedBooking.includes('48h Express'));
  assert.ok(decodedBooking.includes('Ghaziabad'));

  const bundleUrl = buildWhatsappBundleInquiryUrl(
    [
      {
        categoryId: 'kids_uniform',
        name: 'Kids School Uniform Set',
        audience: 'Kids & Family',
        size: '7–9 Y',
        fabricSource: 'tailergram_fabric',
        stitchingPrice: 550,
        fabricAddonPrice: 700,
        designStyle: 'Uniform set',
      },
    ],
    1250
  );
  const decodedBundle = decodeURIComponent(bundleUrl.split('?text=')[1]);
  assert.ok(decodedBundle.includes('Kids School Uniform Set'));
  assert.ok(decodedBundle.includes('7–9 Y'));
});

test('measurement unit helpers convert inches to centimeters and format ranges cleanly', () => {
  assert.equal(convertInchesToCm(40), 101.6);
  assert.equal(convertInchesToCm(17.5), 44.5);
  assert.equal(formatMeasurementValue(40, 'in'), '40 in');
  assert.equal(formatMeasurementValue(40, 'cm'), '101.6 cm');
  assert.equal(formatMeasurementRange(36, 46, 'in'), '36 – 46 in');
  assert.equal(formatMeasurementRange(36, 46, 'cm'), '91.4 – 116.8 cm');

  assert.equal(MEASUREMENT_GUIDE_CATEGORIES.length, 3);
  for (const cat of MEASUREMENT_GUIDE_CATEGORIES) {
    assert.equal(cat.points.length, 5);
    assert.ok(cat.sizeChart.length >= 5);
  }
});

test('FAQ filter narrows by category and search query, and builds WhatsApp FAQ URL', () => {
  assert.equal(filterFaqItems(TAILERGRAM_FAQS, 'All', '').length, TAILERGRAM_FAQS.length);

  const alterationFaqs = filterFaqItems(TAILERGRAM_FAQS, 'Alterations & Payment', '');
  assert.equal(alterationFaqs.length, 2);
  assert.ok(alterationFaqs.every((f) => f.category === 'Alterations & Payment'));

  const ghaziabadMatch = filterFaqItems(TAILERGRAM_FAQS, 'All', 'Ghaziabad');
  assert.ok(ghaziabadMatch.length >= 1);
  assert.ok(ghaziabadMatch[0].answer.includes('Ghaziabad'));

  const codMatch = filterFaqItems(TAILERGRAM_FAQS, 'Alterations & Payment', 'Cash on Delivery');
  assert.equal(codMatch.length, 1);

  const noMatch = filterFaqItems(TAILERGRAM_FAQS, 'All', 'xyznonexistent');
  assert.equal(noMatch.length, 0);

  const faqWaUrl = buildWhatsappFaqInquiryUrl('Bridal lehenga timeline');
  assert.ok(faqWaUrl.startsWith(`https://wa.me/${TAILERGRAM_WHATSAPP_NUMBER}?text=`));
  assert.ok(decodeURIComponent(faqWaUrl.split('?text=')[1]).includes('Bridal lehenga timeline'));
});

test('Admin PIN validation and Google Maps route builder work reliably', () => {
  assert.equal(verifyAdminPin(MASTER_ADMIN_DEFAULT_PIN), true);
  assert.equal(verifyAdminPin('9999'), false);
  assert.equal(verifyAdminPin('4589', '4589'), true);
  assert.equal(isValidAdminPinFormat('2026'), true);
  assert.equal(isValidAdminPinFormat('123456'), true);
  assert.equal(isValidAdminPinFormat('123'), false);
  assert.equal(isValidAdminPinFormat('abcd'), false);

  const mapsUrl = buildGoogleMapsRouteUrl({
    address: 'Plot 14, Indirapuram',
    city: 'Ghaziabad',
    pincode: '201014',
  });
  assert.ok(mapsUrl.startsWith('https://www.google.com/maps/dir/?api=1&origin='));
  assert.ok(decodeURIComponent(mapsUrl).includes(TAILERGRAM_STUDIO_ORIGIN));
  assert.ok(decodeURIComponent(mapsUrl).includes('Plot 14, Indirapuram, Ghaziabad, 201014'));
});

test('buildAdminAnalytics and buildDeliveryPartnerAnalytics compute live pipeline and fleet breakdowns', () => {
  const sampleOrders = [
    {
      id: 'TG1001',
      garmentName: 'Bespoke Dress Shirt',
      customerName: 'Rohan',
      currentStage: 'stitching',
      paymentStatus: 'Paid',
      pickupPartnerId: 'DLV-01',
      deliveryPartnerId: 'DLV-02',
      pricing: { tailorPayout: 700, platformCommission: 300, deliveryPayout: 70, totalAmount: 1090 },
    },
    {
      id: 'TG1002',
      garmentName: 'Silk Blouse',
      customerName: 'Priya',
      currentStage: 'pickup_assigned',
      paymentStatus: 'Pending COD',
      pickupPartnerId: 'DLV-01',
      pricing: { tailorPayout: 665, platformCommission: 285, deliveryPayout: 70, totalAmount: 1040 },
    },
    {
      id: 'TG1003',
      garmentName: 'Replica Kurta',
      customerName: 'Amit',
      currentStage: 'delivered',
      paymentStatus: 'Paid',
      pickupPartnerId: 'DLV-01',
      deliveryPartnerId: 'DLV-02',
      pricing: { tailorPayout: 420, platformCommission: 180, deliveryPayout: 70, totalAmount: 690 },
    },
    {
      id: 'TG1004',
      garmentName: 'Refunded Shirt',
      customerName: 'Test',
      currentStage: 'order_placed',
      paymentStatus: 'Refunded',
      pricing: { tailorPayout: 350, platformCommission: 150, deliveryPayout: 70, totalAmount: 590 },
    },
  ] as unknown as TailoringOrder[];

  const adminStats = buildAdminAnalytics(sampleOrders);
  assert.equal(adminStats.totalNonRefundedOrders, 3);
  assert.equal(adminStats.revenueSeries.length, 3);
  assert.equal(adminStats.codPendingTotal, 1040);
  assert.equal(adminStats.prepaidTotal, 1780);
  assert.equal(adminStats.stageSlices.length, 3);

  const partners = [
    { id: 'DLV-01', name: 'Arvind Tiwari', zone: 'Indirapuram', status: 'Approved' },
    { id: 'DLV-02', name: 'Deepak Verma', zone: 'Vaishali', status: 'Approved' },
    { id: 'DLV-03', name: 'Pending Rider', zone: 'Noida', status: 'Pending' },
  ];

  const deliveryStats = buildDeliveryPartnerAnalytics(sampleOrders, partners, 'DLV-01');
  assert.equal(deliveryStats.partnerComparison.length, 2);
  assert.equal(deliveryStats.partnerComparison[0].pickupsCompleted, 2);
  assert.equal(deliveryStats.partnerComparison[0].activeQueue, 1);
  assert.equal(deliveryStats.partnerComparison[1].deliveriesCompleted, 1);
  assert.equal(deliveryStats.fleetTotalEarnings, 3 * 45);
  assert.equal(deliveryStats.selectedTotalTrips, 3);
});





