import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  MessageSquareText,
  Ruler,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_SAVED_MEASUREMENTS } from '../data/seedData';
import type {
  Coupon,
  FabricSource,
  FitPreference,
  GarmentCategory,
  Measurements,
  PaymentMethod,
  RegisteredRoleProfile,
  SampleUploads,
  SelectedCostumeItem,
  StitchMode,
  TailoringOrder,
} from '../types/tailergram';
import {
  GARMENT_AUDIENCE_TABS,
  buildWhatsappBookingInquiryUrl,
  calculateMultiCostumePricing,
  calculateOrderPricing,
  formatINR,
  formatLiveStageTimestamp,
  formatOrderDateLabel,
  resolveBookingContactDefaults,
  validateBookingForm,
} from '../utils/tailergramLogic';
import { generateUniqueOrderId } from '../utils/cloudSyncHelpers';
import { MeasurementGuideSection } from './MeasurementGuideSection';
import { MediaImage } from './MediaImage';

interface BookingViewProps {
  categories: GarmentCategory[];
  coupons: Coupon[];
  existingOrders: TailoringOrder[];
  commissionPercent: number;
  savedCustomerProfile?: RegisteredRoleProfile | null;
  authUser?: { displayName: string | null; email: string | null } | null;
  initialStitchMode?: StitchMode;
  initialCategoryId?: string;
  initialFabricSource?: FabricSource;
  initialDesignStyle?: string;
  initialSelectedCostumes?: SelectedCostumeItem[];
  initialPaymentMethod?: PaymentMethod;
  initialCouponCode?: string;
  onOrderCreated: (order: TailoringOrder) => void;
  onCancel: () => void;
}

const PAYMENT_OPTIONS: PaymentMethod[] = [
  'UPI',
  'Cash on Delivery',
  'Debit/Credit Card',
  'Net Banking',
  'Wallet',
];

const PICKUP_SLOTS = [
  '9:00 AM – 11:00 AM',
  '11:00 AM – 1:00 PM',
  '2:00 PM – 4:00 PM',
  '4:00 PM – 6:00 PM',
  '6:00 PM – 8:00 PM',
];

function getDefaultDeliveryDate(daysAhead: number): string {
  const now = new Date();
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function BookingView({
  categories,
  coupons,
  existingOrders,
  commissionPercent,
  savedCustomerProfile = null,
  authUser = null,
  initialStitchMode = 'new_clothes',
  initialCategoryId,
  initialFabricSource = 'customer_fabric',
  initialDesignStyle,
  initialSelectedCostumes,
  initialPaymentMethod = 'UPI',
  initialCouponCode = '',
  onOrderCreated,
  onCancel,
}: BookingViewProps) {
  const initialCategory =
    categories.find((c) => c.id === initialCategoryId) ?? categories[0];
  const [bundleItems, setBundleItems] = useState<SelectedCostumeItem[]>(
    initialSelectedCostumes && initialSelectedCostumes.length > 1 ? initialSelectedCostumes : []
  );
  const [stitchMode, setStitchMode] = useState<StitchMode>(initialStitchMode);
  const [categoryId, setCategoryId] = useState<string>(
    initialCategory?.id || 'shirt'
  );
  const [quantity, setQuantity] = useState<number>(
    initialSelectedCostumes && initialSelectedCostumes.length > 1
      ? initialSelectedCostumes.length
      : 1
  );
  const [fabricSource, setFabricSource] = useState<FabricSource>(initialFabricSource);
  const [designStyle, setDesignStyle] = useState<string>(
    initialDesignStyle ||
      initialCategory?.defaultDesignStyle ||
      'Semi-spread collar, clean French placket, rounded single cuffs'
  );
  const [isExpress, setIsExpress] = useState<boolean>(false);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>(() =>
    getDefaultDeliveryDate(5)
  );

  const contactDefaults = useMemo(
    () => resolveBookingContactDefaults(savedCustomerProfile, authUser),
    [savedCustomerProfile, authUser]
  );

  const [customerName, setCustomerName] = useState<string>(contactDefaults.customerName);
  const [customerPhone, setCustomerPhone] = useState<string>(contactDefaults.customerPhone);
  const [customerEmail, setCustomerEmail] = useState<string>(contactDefaults.customerEmail);
  const [pickupAddress, setPickupAddress] = useState<string>(contactDefaults.pickupAddress);
  const [city, setCity] = useState<string>(contactDefaults.city);
  const [pincode, setPincode] = useState<string>(contactDefaults.pincode);
  const [pickupSlot, setPickupSlot] = useState<string>(PICKUP_SLOTS[1]);
  const [profileAutofillBanner, setProfileAutofillBanner] = useState<string>(
    contactDefaults.isFromSavedProfile
      ? 'Details auto-filled from your registered customer profile.'
      : ''
  );

  const [useOldGarmentAsMeasurement, setUseOldGarmentAsMeasurement] = useState<boolean>(
    initialStitchMode === 'like_old_clothes'
  );
  const [measurements, setMeasurements] = useState<Measurements>({
    height: '',
    shoulder: '',
    chest: '',
    waist: '',
    hip: '',
    sleeveLength: '',
    shirtLength: '',
    pantLength: '',
    fitPreference: contactDefaults.fitPreference,
    additionalNotes: '',
  });

  useEffect(() => {
    if (!contactDefaults.isFromSavedProfile && !authUser) return;
    setCustomerName((prev) => prev || contactDefaults.customerName);
    setCustomerPhone((prev) => prev || contactDefaults.customerPhone);
    setCustomerEmail((prev) => prev || contactDefaults.customerEmail);
    setPickupAddress((prev) => prev || contactDefaults.pickupAddress);
    setPincode((prev) => prev || contactDefaults.pincode);
    if (contactDefaults.isFromSavedProfile) {
      setCity(contactDefaults.city);
      setProfileAutofillBanner('Details auto-filled from your registered customer profile.');
    }
  }, [contactDefaults, authUser]);

  const handleApplySavedContactProfile = () => {
    setCustomerName(contactDefaults.customerName);
    setCustomerPhone(contactDefaults.customerPhone);
    setCustomerEmail(contactDefaults.customerEmail);
    setPickupAddress(contactDefaults.pickupAddress);
    setCity(contactDefaults.city);
    setPincode(contactDefaults.pincode);
    setMeasurements((prev) => ({ ...prev, fitPreference: contactDefaults.fitPreference }));
    setProfileAutofillBanner('Details synced from your saved customer profile.');
    setErrors((prev) => {
      const next = { ...prev };
      delete next.customerName;
      delete next.customerPhone;
      delete next.customerEmail;
      delete next.pickupAddress;
      delete next.city;
      delete next.pincode;
      return next;
    });
  };

  const [sampleUploads, setSampleUploads] = useState<SampleUploads>({
    specialInstructions: '',
  });

  const [couponInput, setCouponInput] = useState<string>(initialCouponCode);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(
    initialCouponCode.trim().toUpperCase()
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initialPaymentMethod);
  const [whatsappUpdatesEnabled, setWhatsappUpdatesEnabled] = useState<boolean>(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string>('');

  // Master Tailor Fit Consultation (server-side Gemini high-thinking)
  const [advisorOpen, setAdvisorOpen] = useState<boolean>(false);
  const [advisorQuestion, setAdvisorQuestion] = useState<string>('');
  const [advisorReply, setAdvisorReply] = useState<string>('');
  const [advisorError, setAdvisorError] = useState<string>('');
  const [advisorLoading, setAdvisorLoading] = useState<boolean>(false);
  const [measurementGuideOpen, setMeasurementGuideOpen] = useState<boolean>(false);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? categories[0],
    [categories, categoryId]
  );

  const isMultiCostumeOrder = bundleItems.length > 1;

  const { pricing, appliedCoupon, couponError } = useMemo(() => {
    if (isMultiCostumeOrder) {
      return calculateMultiCostumePricing({
        items: bundleItems,
        isExpress,
        couponCode: appliedCouponCode,
        coupons,
        platformCommissionPercent: commissionPercent,
      });
    }
    return calculateOrderPricing({
      category: selectedCategory,
      quantity,
      fabricSource,
      isExpress,
      couponCode: appliedCouponCode,
      coupons,
      platformCommissionPercent: commissionPercent,
    });
  }, [
    isMultiCostumeOrder,
    bundleItems,
    selectedCategory,
    quantity,
    fabricSource,
    isExpress,
    appliedCouponCode,
    coupons,
    commissionPercent,
  ]);

  const handleModeSwitch = (mode: StitchMode) => {
    setStitchMode(mode);
    setUseOldGarmentAsMeasurement(mode === 'like_old_clothes');
  };

  const handleLoadSavedProfile = () => {
    setMeasurements({ ...DEFAULT_SAVED_MEASUREMENTS });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.chest;
      delete next.waist;
      delete next.shoulder;
      return next;
    });
  };

  const handleFileUpload = (
    e: ChangeEvent<HTMLInputElement>,
    field: 'oldGarmentPhoto' | 'designPhoto' | 'measurementChart'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError(
        `"${file.name}" exceeds 1.5 MB. Please choose a smaller photo so your order saves smoothly.`
      );
      e.target.value = '';
      return;
    }
    setUploadError('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : undefined;
      setSampleUploads((prev) => ({
        ...prev,
        [field]: result,
        [`${field}Name`]: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCoupon = () => {
    setAppliedCouponCode(couponInput.trim().toUpperCase());
  };

  const handleAskMasterTailor = async () => {
    if (!advisorQuestion.trim()) return;
    setAdvisorLoading(true);
    setAdvisorError('');
    setAdvisorReply('');
    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'fit',
          prompt: `Garment: ${selectedCategory.name}. Mode: ${
            stitchMode === 'like_old_clothes' ? 'Stitch like old clothes' : 'Stitch new clothes'
          }. Fabric: ${
            fabricSource === 'customer_fabric' ? 'Customer fabric' : 'Tailergram fabric'
          }. Question: ${advisorQuestion.trim()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdvisorError(data.error || 'Could not reach the consultation desk right now.');
      } else {
        setAdvisorReply(data.answer);
      }
    } catch {
      setAdvisorError('Network error while connecting to the consultation desk.');
    } finally {
      setAdvisorLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateBookingForm({
      stitchMode,
      customerName,
      customerPhone,
      customerEmail,
      pickupAddress,
      city,
      pincode,
      categoryId: selectedCategory.id,
      quantity,
      expectedDeliveryDate,
      measurements,
      useOldGarmentAsMeasurement,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      const fieldIdMap: Record<string, string> = {
        expectedDeliveryDate: 'expected-delivery',
        shoulder: 'measure-shoulder',
        chest: 'measure-chest',
        waist: 'measure-waist',
        customerName: 'customer-name',
        customerPhone: 'customer-phone',
        customerEmail: 'customer-email',
        pickupAddress: 'pickup-address',
        city: 'pickup-city',
        pincode: 'pickup-pincode',
      };
      const firstErrorKey = Object.keys(validation.errors)[0];
      const targetId = firstErrorKey ? fieldIdMap[firstErrorKey] : undefined;
      if (targetId) {
        const el = document.getElementById(targetId);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (el instanceof HTMLInputElement) {
          el.focus({ preventScroll: true });
        }
      }
      return;
    }

    setErrors({});
    const orderId = generateUniqueOrderId(existingOrders.map((o) => o.id));
    const now = new Date();
    const nowLabel = `${formatOrderDateLabel(now)}, ${formatLiveStageTimestamp(now).split(', ')[1] ?? 'Just Now'}`;
    const stageTimestamp = formatLiveStageTimestamp(now);
    const randomOtp = () => String(1000 + Math.floor(Math.random() * 9000));

    const resolvedGarmentName = isMultiCostumeOrder
      ? `${bundleItems.length} Costumes: ${bundleItems
          .slice(0, 2)
          .map((item) => item.name)
          .join(', ')}${bundleItems.length > 2 ? ` +${bundleItems.length - 2} more` : ''}`
      : selectedCategory.name;
    const resolvedQuantity = isMultiCostumeOrder ? bundleItems.length : quantity;

    const newOrder: TailoringOrder = {
      id: orderId,
      createdAt: nowLabel,
      stitchMode,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      pickupAddress: pickupAddress.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      pickupSlot,
      categoryId: selectedCategory.id,
      garmentName: resolvedGarmentName,
      quantity: resolvedQuantity,
      fabricSource,
      designStyle: designStyle.trim() || 'Standard bespoke finish',
      expectedDeliveryDate,
      isExpress,
      measurements: useOldGarmentAsMeasurement
        ? {
            ...measurements,
            additionalNotes:
              measurements.additionalNotes ||
              'Tailor to measure directly from collected reference garment.',
          }
        : measurements,
      sampleUploads,
      couponCode: appliedCoupon ? appliedCoupon.code : '',
      paymentMethod,
      paymentStatus: paymentMethod === 'Cash on Delivery' ? 'Pending COD' : 'Paid',
      pricing,
      currentStage: 'order_placed',
      stageHistory: [
        {
          stage: 'order_placed',
          timestamp: stageTimestamp,
          note:
            stitchMode === 'like_old_clothes'
              ? 'Order placed with reference garment sample pickup scheduled.'
              : 'Order placed online with custom tailoring specifications.',
        },
      ],
      pickupOtp: randomOtp(),
      deliveryOtp: randomOtp(),
      whatsappUpdatesEnabled,
    };

    onOrderCreated(newOrder);
  };

  return (
    <div className="bg-[#FAF9F7] min-h-screen py-10 lg:py-14">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-sm text-[#5E5A52] hover:text-[#171614] mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Services
            </button>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171614]">
              Book Doorstep Tailoring
            </h1>
            <p className="text-sm text-[#5E5A52] mt-1">
              Share your garment details and pickup slot. Measurements and sample photos stay
              private to you, your assigned tailor, and quality supervisors.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAdvisorOpen((prev) => !prev)}
            className="self-start inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#16423C] bg-white border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4" aria-hidden="true" />
            {advisorOpen ? 'Hide Fit Advice' : 'Ask a Master Tailor'}
          </button>
        </div>

        {advisorOpen && (
          <section
            aria-label="Master Tailor Consultation"
            className="mb-8 p-6 rounded-xl bg-white border border-[#E4E0D8]"
          >
            <h2 className="text-base font-semibold text-[#171614]">
              Master Tailor Fit &amp; Fabric Consultation
            </h2>
            <p className="text-xs text-[#5E5A52] mt-0.5 mb-3">
              Unsure about collar proportions, sleeve ease, or fabric length? Ask before booking pickup.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <label htmlFor="tailor-advisor-input" className="sr-only">
                Ask a tailoring question
              </label>
              <input
                id="tailor-advisor-input"
                type="text"
                value={advisorQuestion}
                onChange={(e) => setAdvisorQuestion(e.target.value)}
                placeholder="Example: How much fabric is needed for a full-sleeve linen shirt for a 40-inch chest?"
                className="flex-1 px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
              />
              <button
                type="button"
                onClick={handleAskMasterTailor}
                disabled={advisorLoading || !advisorQuestion.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {advisorLoading ? 'Consulting...' : 'Get Tailor Advice'}
              </button>
            </div>
            {advisorError && (
              <p role="alert" className="mt-3 text-sm text-[#B42318]">
                {advisorError}
              </p>
            )}
            {advisorReply && (
              <div className="mt-4 p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] text-sm text-[#171614] whitespace-pre-line leading-relaxed">
                {advisorReply}
              </div>
            )}
          </section>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-8">
              {/* Step 1: Choose Stitching Mode */}
              <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8]">
                <h2 className="font-editorial text-xl font-medium text-[#171614] mb-1">
                  1. Choose Stitching Option
                </h2>
                <p className="text-xs text-[#5E5A52] mb-5">
                  Select whether you are providing body measurements or sending an existing garment to replicate.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('new_clothes')}
                    aria-pressed={stitchMode === 'new_clothes'}
                    className={`text-left p-5 rounded-lg border transition-colors cursor-pointer ${
                      stitchMode === 'new_clothes'
                        ? 'border-[#16423C] bg-[#16423C]/5'
                        : 'border-[#E4E0D8] bg-[#FAF9F7] hover:border-[#16423C]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-semibold text-[#171614]">
                        Option 1: Stitch New Clothes
                      </span>
                      {stitchMode === 'new_clothes' && (
                        <Check className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-[#5E5A52] leading-relaxed">
                      Enter your measurements or load your saved measurement chart for a fresh bespoke cut.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeSwitch('like_old_clothes')}
                    aria-pressed={stitchMode === 'like_old_clothes'}
                    className={`text-left p-5 rounded-lg border transition-colors cursor-pointer ${
                      stitchMode === 'like_old_clothes'
                        ? 'border-[#16423C] bg-[#16423C]/5'
                        : 'border-[#E4E0D8] bg-[#FAF9F7] hover:border-[#16423C]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-semibold text-[#171614]">
                        Option 2: Stitch Like Old Clothes
                      </span>
                      {stitchMode === 'like_old_clothes' && (
                        <Check className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-xs text-[#5E5A52] leading-relaxed">
                      Hand over a favorite well-fitting garment during pickup—we replicate its exact fit.
                    </p>
                  </button>
                </div>
              </section>

              {/* Step 2: Clothing & Fabric Details */}
              <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8]">
                <h2 className="font-editorial text-xl font-medium text-[#171614] mb-1">
                  2. Garment &amp; Fabric Details
                </h2>
                <p className="text-xs text-[#5E5A52] mb-5">
                  Choose garment type, quantity, fabric source, and target delivery date.
                </p>

                {isMultiCostumeOrder ? (
                  <div
                    data-testid="booking-multi-costume-list"
                    className="mb-5 p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-dashed border-[#D8D1C5]">
                      <div>
                        <p className="text-xs uppercase tracking-[0.12em] font-semibold text-[#16423C]">
                          Multi-Costume Stitching Order ({bundleItems.length} Outfits)
                        </p>
                        <p className="text-xs text-[#5E5A52] mt-0.5">
                          All selected costumes are collected &amp; delivered together for one ₹90
                          pickup + delivery fee.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onCancel}
                        className="text-xs font-medium text-[#16423C] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Change Costumes
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {bundleItems.map((item) => {
                        const lineTotal =
                          item.stitchingPrice +
                          (item.fabricSource === 'tailergram_fabric' ? item.fabricAddonPrice : 0);
                        return (
                          <div
                            key={item.categoryId}
                            className="flex items-center gap-3 p-2.5 rounded-md bg-white border border-[#E4E0D8]"
                          >
                            <div className="w-14 h-11 rounded overflow-hidden bg-[#F2F0EC] shrink-0">
                              <MediaImage
                                src={item.imageUrl}
                                alt={item.name}
                                fallbackTitle={item.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#171614] truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#5E5A52] truncate">
                                {item.audience} · Size {item.size} ·{' '}
                                {item.fabricSource === 'tailergram_fabric'
                                  ? 'With Tailergram Fabric'
                                  : 'Own Cloth'}
                              </p>
                            </div>
                            <span className="font-mono text-xs font-semibold text-[#171614] tabular-nums shrink-0">
                              {formatINR(lineTotal)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${item.name}`}
                              onClick={() => {
                                const next = bundleItems.filter(
                                  (b) => b.categoryId !== item.categoryId
                                );
                                if (next.length === 1) {
                                  const remaining = next[0];
                                  setBundleItems([]);
                                  setCategoryId(remaining.categoryId);
                                  setFabricSource(remaining.fabricSource);
                                  setDesignStyle(remaining.designStyle);
                                  setQuantity(1);
                                } else {
                                  setBundleItems(next);
                                  setQuantity(next.length);
                                }
                              }}
                              className="p-1 text-[#5E5A52] hover:text-[#B42318] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {!isMultiCostumeOrder && (
                    <>
                      <div>
                        <label
                          htmlFor="garment-category"
                          className="block text-xs font-medium text-[#171614] mb-1.5"
                        >
                          Costume / Garment Category
                        </label>
                        <select
                          id="garment-category"
                          value={categoryId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setCategoryId(nextId);
                            const nextCat = categories.find((c) => c.id === nextId);
                            if (nextCat?.defaultDesignStyle) {
                              setDesignStyle(nextCat.defaultDesignStyle);
                            }
                          }}
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                        >
                          {GARMENT_AUDIENCE_TABS.filter((tab) => tab !== 'All').map((audience) => {
                            const groupItems = categories.filter((c) => c.audience === audience);
                            if (groupItems.length === 0) return null;
                            return (
                              <optgroup key={audience} label={audience}>
                                {groupItems.map((cat) => (
                                  <option key={cat.id} value={cat.id}>
                                    {cat.name} — {formatINR(cat.stitchingPrice)}
                                  </option>
                                ))}
                              </optgroup>
                            );
                          })}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="garment-quantity"
                          className="block text-xs font-medium text-[#171614] mb-1.5"
                        >
                          Number of Garments
                        </label>
                        <input
                          id="garment-quantity"
                          type="number"
                          min={1}
                          max={20}
                          value={quantity}
                          onChange={(e) =>
                            setQuantity(Math.max(1, Math.min(20, Number(e.target.value) || 1)))
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614] tabular-nums"
                        />
                      </div>

                      {/* Selected Costume Visual Summary */}
                      {selectedCategory && (
                        <div
                          data-testid="booking-selected-costume-preview"
                          className="sm:col-span-2 flex items-center gap-4 p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]"
                        >
                          <div className="w-20 h-16 rounded-md overflow-hidden bg-[#F2F0EC] border border-[#E4E0D8] shrink-0">
                            <MediaImage
                              src={selectedCategory.imageUrl}
                              alt={selectedCategory.name}
                              fallbackTitle={selectedCategory.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] uppercase tracking-[0.1em] text-[#9A6B2F] font-semibold">
                              <span>{selectedCategory.audience}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[#5E5A52]">
                                {selectedCategory.turnaroundDays} days standard
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[#171614] truncate mt-0.5">
                              {selectedCategory.name}
                            </p>
                            <p className="text-xs text-[#5E5A52] truncate mt-0.5">
                              {selectedCategory.fabricNote || selectedCategory.summary}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="sm:col-span-2">
                        <span className="block text-xs font-medium text-[#171614] mb-2">
                          Who Will Provide the Fabric?
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setFabricSource('customer_fabric')}
                            aria-pressed={fabricSource === 'customer_fabric'}
                            className={`px-4 py-3 text-left rounded-md border text-sm transition-colors cursor-pointer ${
                              fabricSource === 'customer_fabric'
                                ? 'border-[#16423C] bg-[#16423C]/5 text-[#171614] font-medium'
                                : 'border-[#E4E0D8] bg-[#FAF9F7] text-[#5E5A52]'
                            }`}
                          >
                            I will provide my own fabric (₹0 fabric fee)
                          </button>
                          <button
                            type="button"
                            onClick={() => setFabricSource('tailergram_fabric')}
                            aria-pressed={fabricSource === 'tailergram_fabric'}
                            className={`px-4 py-3 text-left rounded-md border text-sm transition-colors cursor-pointer ${
                              fabricSource === 'tailergram_fabric'
                                ? 'border-[#16423C] bg-[#16423C]/5 text-[#171614] font-medium'
                                : 'border-[#E4E0D8] bg-[#FAF9F7] text-[#5E5A52]'
                            }`}
                          >
                            Tailergram supplies fabric (+{formatINR(selectedCategory.fabricAddonPrice)} / piece)
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label
                      htmlFor="design-style"
                      className="block text-xs font-medium text-[#171614] mb-1.5"
                    >
                      Design &amp; Style Preference
                    </label>
                    <input
                      id="design-style"
                      type="text"
                      value={designStyle}
                      onChange={(e) => setDesignStyle(e.target.value)}
                      placeholder="e.g., Boat neck, French cuff, mandarin collar"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="expected-delivery"
                      className="block text-xs font-medium text-[#171614] mb-1.5"
                    >
                      Expected Delivery Date
                    </label>
                    <input
                      id="expected-delivery"
                      type="date"
                      value={expectedDeliveryDate}
                      onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    />
                    {errors.expectedDeliveryDate && (
                      <p className="text-xs text-[#B42318] mt-1">{errors.expectedDeliveryDate}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2 pt-1">
                    <label className="inline-flex items-center gap-2.5 text-sm text-[#171614] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isExpress}
                        onChange={(e) => {
                          setIsExpress(e.target.checked);
                          if (e.target.checked) {
                            setExpectedDeliveryDate(getDefaultDeliveryDate(2));
                          } else {
                            setExpectedDeliveryDate(
                              getDefaultDeliveryDate(selectedCategory?.turnaroundDays || 5)
                            );
                          }
                        }}
                        className="w-4 h-4 accent-[#16423C]"
                      />
                      <span>Express 48-Hour Tailoring Priority (+₹180 per garment)</span>
                    </label>
                  </div>
                </div>
              </section>

              {/* Step 3: Measurements */}
              <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-editorial text-xl font-medium text-[#171614]">
                      3. Measurement Details (Inches)
                    </h2>
                    <p className="text-xs text-[#5E5A52]">
                      Provide measurements below, load a saved profile, or let our tailor measure your sample garment.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="booking-open-measurement-guide-btn"
                      onClick={() => setMeasurementGuideOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#16423C] bg-white border border-[#16423C]/40 hover:border-[#16423C] hover:bg-[#FAF9F7] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
                      Visual Guide
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSavedProfile}
                      className="px-3.5 py-1.5 text-xs font-medium text-[#16423C] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Load Saved Profile
                    </button>
                  </div>
                </div>

                {stitchMode === 'like_old_clothes' && (
                  <label className="flex items-start gap-2.5 p-4 mb-5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] text-sm text-[#171614] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useOldGarmentAsMeasurement}
                      onChange={(e) => setUseOldGarmentAsMeasurement(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-[#16423C]"
                    />
                    <span>
                      Measure directly from my old sample garment during pickup (manual inches optional).
                    </span>
                  </label>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[
                    { key: 'height', label: 'Height', placeholder: `5'10"` },
                    { key: 'shoulder', label: 'Shoulder *', placeholder: '17.5' },
                    { key: 'chest', label: 'Chest / Bust *', placeholder: '40' },
                    { key: 'waist', label: 'Waist *', placeholder: '33' },
                    { key: 'hip', label: 'Hip', placeholder: '39' },
                    { key: 'sleeveLength', label: 'Sleeve Length', placeholder: '24.5' },
                    { key: 'shirtLength', label: 'Shirt / Kurta Length', placeholder: '29' },
                    { key: 'pantLength', label: 'Pant / Trouser Length', placeholder: '41' },
                  ].map((field) => {
                    const key = field.key as keyof Measurements;
                    return (
                      <div key={field.key}>
                        <label
                          htmlFor={`measure-${field.key}`}
                          className="block text-xs font-medium text-[#171614] mb-1"
                        >
                          {field.label}
                        </label>
                        <input
                          id={`measure-${field.key}`}
                          type="text"
                          value={measurements[key]}
                          onChange={(e) =>
                            setMeasurements((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder={field.placeholder}
                          className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614] tabular-nums"
                        />
                        {errors[field.key] && (
                          <p className="text-xs text-[#B42318] mt-1">{errors[field.key]}</p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <span className="block text-xs font-medium text-[#171614] mb-1.5">
                      Fit Preference
                    </span>
                    <div className="flex items-center gap-1 p-1 bg-[#FAF9F7] border border-[#E4E0D8] rounded-md">
                      {(['Tailored', 'Regular', 'Relaxed'] as FitPreference[]).map((fit) => (
                        <button
                          key={fit}
                          type="button"
                          onClick={() =>
                            setMeasurements((prev) => ({ ...prev, fitPreference: fit }))
                          }
                          className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                            measurements.fitPreference === fit
                              ? 'bg-[#16423C] text-white'
                              : 'text-[#5E5A52] hover:text-[#171614]'
                          }`}
                        >
                          {fit}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="measure-notes"
                      className="block text-xs font-medium text-[#171614] mb-1.5"
                    >
                      Additional Fitting Notes
                    </label>
                    <input
                      id="measure-notes"
                      type="text"
                      value={measurements.additionalNotes}
                      onChange={(e) =>
                        setMeasurements((prev) => ({
                          ...prev,
                          additionalNotes: e.target.value,
                        }))
                      }
                      placeholder="e.g., Extra 0.5 inch ease on watch wrist"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    />
                  </div>
                </div>
              </section>

              {/* Step 4: Sample & Reference Photo Uploads */}
              <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8]">
                <h2 className="font-editorial text-xl font-medium text-[#171614] mb-1">
                  4. Sample &amp; Reference Uploads (Optional)
                </h2>
                <p className="text-xs text-[#5E5A52] mb-5">
                  Upload photos of your old garment, inspiration design, or a handwritten measurement slip.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                  {[
                    {
                      field: 'oldGarmentPhoto' as const,
                      label: 'Old Garment Photo',
                      nameKey: 'oldGarmentPhotoName' as const,
                    },
                    {
                      field: 'designPhoto' as const,
                      label: 'Design Inspiration',
                      nameKey: 'designPhotoName' as const,
                    },
                    {
                      field: 'measurementChart' as const,
                      label: 'Measurement Chart',
                      nameKey: 'measurementChartName' as const,
                    },
                  ].map((item) => {
                    const preview = sampleUploads[item.field];
                    const fileName = sampleUploads[item.nameKey];
                    return (
                      <label
                        key={item.field}
                        className="flex flex-col items-center justify-center p-4 rounded-lg border border-dashed border-[#C7C1B5] bg-[#FAF9F7] hover:border-[#16423C] transition-colors cursor-pointer text-center min-h-[120px]"
                      >
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFileUpload(e, item.field)}
                          className="sr-only"
                        />
                        {preview ? (
                          <img
                            src={preview}
                            alt={item.label}
                            className="w-16 h-16 object-cover rounded mb-2 border border-[#E4E0D8]"
                          />
                        ) : (
                          <Upload className="w-5 h-5 text-[#5E5A52] mb-2" aria-hidden="true" />
                        )}
                        <span className="text-xs font-medium text-[#171614]">{item.label}</span>
                        <span className="text-[11px] text-[#5E5A52] mt-0.5 truncate max-w-full">
                          {fileName || 'Choose image'}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {uploadError && (
                  <p role="alert" className="text-xs text-[#B42318] mb-4">
                    {uploadError}
                  </p>
                )}

                <div>
                  <label
                    htmlFor="special-instructions"
                    className="block text-xs font-medium text-[#171614] mb-1.5"
                  >
                    Special Stitching Instructions for Tailor
                  </label>
                  <textarea
                    id="special-instructions"
                    rows={2}
                    value={sampleUploads.specialInstructions}
                    onChange={(e) =>
                      setSampleUploads((prev) => ({
                        ...prev,
                        specialInstructions: e.target.value,
                      }))
                    }
                    placeholder="Button color, monogram initials, piping preference, or pocket requests..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                  />
                </div>
              </section>

              {/* Step 5: Personal & Doorstep Pickup Details */}
              <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-editorial text-xl font-medium text-[#171614] mb-1">
                      5. Personal &amp; Doorstep Pickup Details
                    </h2>
                    <p className="text-xs text-[#5E5A52]">
                      Our verified pickup partner will arrive during your chosen slot with an OTP confirmation code.
                    </p>
                  </div>
                  {contactDefaults.isFromSavedProfile && (
                    <button
                      type="button"
                      data-testid="booking-refill-profile-btn"
                      onClick={handleApplySavedContactProfile}
                      className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#16423C] text-xs font-medium text-[#16423C] bg-[#FAF9F7] hover:bg-[#16423C] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Re-fill from Profile
                    </button>
                  )}
                </div>

                {profileAutofillBanner && (
                  <div
                    data-testid="booking-profile-autofill-banner"
                    className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#EDF5F2] border border-[#CFE2DC] text-xs text-[#16423C] flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{profileAutofillBanner}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Full Name *
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Aarav Kapoor"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    />
                    {errors.customerName && (
                      <p className="text-xs text-[#B42318] mt-1">{errors.customerName}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Mobile Number (WhatsApp) *
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614] tabular-nums"
                    />
                    {errors.customerPhone && (
                      <p className="text-xs text-[#B42318] mt-1">{errors.customerPhone}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="customer-email"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Email Address *
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="aarav@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    />
                    {errors.customerEmail && (
                      <p className="text-xs text-[#B42318] mt-1">{errors.customerEmail}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pickup-address"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Full Pickup Address *
                    </label>
                    <input
                      id="pickup-address"
                      type="text"
                      value={pickupAddress}
                      onChange={(e) => setPickupAddress(e.target.value)}
                      placeholder="House / Flat No., Street, Colony, Landmark"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    />
                    {errors.pickupAddress && (
                      <p className="text-xs text-[#B42318] mt-1">{errors.pickupAddress}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="pickup-city"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      City *
                    </label>
                    <input
                      id="pickup-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    />
                    {errors.city && <p className="text-xs text-[#B42318] mt-1">{errors.city}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="pickup-pincode"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Pincode *
                    </label>
                    <input
                      id="pickup-pincode"
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="201009"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614] tabular-nums"
                    />
                    {errors.pincode && (
                      <p className="text-xs text-[#B42318] mt-1">{errors.pincode}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pickup-slot"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      Preferred Doorstep Pickup Window
                    </label>
                    <select
                      id="pickup-slot"
                      value={pickupSlot}
                      onChange={(e) => setPickupSlot(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                    >
                      {PICKUP_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>
            </div>

            {/* Right 4 Columns: Sticky Contiguous Price Summary & Payment */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 p-6 rounded-xl bg-white border border-[#E4E0D8]">
              <h2 className="font-editorial text-xl font-medium text-[#171614] mb-1">
                Order Summary
              </h2>
              <p className="text-xs text-[#5E5A52] mb-5">
                {isMultiCostumeOrder
                  ? `${bundleItems.length} Costumes Selected · Single Doorstep Pickup`
                  : `${selectedCategory.name} × ${quantity} · ${
                      stitchMode === 'like_old_clothes' ? 'Sample Replica' : 'New Custom Stitch'
                    }`}
              </p>

              <div className="mb-5 pb-5 border-b border-[#E4E0D8]">
                <label
                  htmlFor="coupon-code"
                  className="block text-xs font-medium text-[#171614] mb-1.5"
                >
                  Discount Coupon
                </label>
                <div className="flex gap-2">
                  <input
                    id="coupon-code"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Try FIRST100"
                    className="flex-1 min-w-0 px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614] uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 text-xs font-medium text-[#171614] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs text-[#16423C] mt-1.5">
                    Applied {appliedCoupon.code}: saving {formatINR(pricing.discountAmount)}.
                  </p>
                )}
                {couponError && <p className="text-xs text-[#B42318] mt-1.5">{couponError}</p>}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="text-[11px] text-[#5E5A52]">Tap to apply:</span>
                  {coupons.map((coupon) => (
                    <button
                      key={coupon.code}
                      type="button"
                      onClick={() => {
                        setCouponInput(coupon.code);
                        setAppliedCouponCode(coupon.code);
                      }}
                      className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                        appliedCouponCode === coupon.code
                          ? 'bg-[#16423C] text-white border-[#16423C]'
                          : 'bg-[#FAF9F7] text-[#16423C] border-[#E4E0D8] hover:border-[#16423C]'
                      }`}
                    >
                      {coupon.code}
                    </button>
                  ))}
                </div>
              </div>

              <dl className="space-y-2.5 text-sm mb-5 pb-5 border-b border-[#E4E0D8]">
                <div className="flex justify-between">
                  <dt className="text-[#5E5A52]">Stitching Charges</dt>
                  <dd className="font-mono text-[#171614] tabular-nums">
                    {formatINR(pricing.stitchingCharge)}
                  </dd>
                </div>
                {pricing.fabricCharge > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-[#5E5A52]">Tailergram Fabric</dt>
                    <dd className="font-mono text-[#171614] tabular-nums">
                      {formatINR(pricing.fabricCharge)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-[#5E5A52]">Doorstep Pickup</dt>
                  <dd className="font-mono text-[#171614] tabular-nums">
                    {formatINR(pricing.pickupCharge)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#5E5A52]">Doorstep Delivery</dt>
                  <dd className="font-mono text-[#171614] tabular-nums">
                    {formatINR(pricing.deliveryCharge)}
                  </dd>
                </div>
                {pricing.expressCharge > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-[#5E5A52]">Express 48h Priority</dt>
                    <dd className="font-mono text-[#171614] tabular-nums">
                      {formatINR(pricing.expressCharge)}
                    </dd>
                  </div>
                )}
                {pricing.discountAmount > 0 && (
                  <div className="flex justify-between text-[#16423C]">
                    <dt>Coupon Savings</dt>
                    <dd className="font-mono tabular-nums">
                      −{formatINR(pricing.discountAmount)}
                    </dd>
                  </div>
                )}
                <div className="pt-3 border-t border-[#E4E0D8] flex justify-between items-baseline">
                  <dt className="font-semibold text-[#171614]">Total Payable</dt>
                  <dd className="font-mono text-xl font-semibold text-[#171614] tabular-nums">
                    {formatINR(pricing.totalAmount)}
                  </dd>
                </div>
              </dl>

              <div className="mb-5">
                <span className="block text-xs font-medium text-[#171614] mb-2">
                  Payment Method
                </span>
                <div className="space-y-2">
                  {PAYMENT_OPTIONS.map((method) => (
                    <label
                      key={method}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-md border text-sm cursor-pointer transition-colors ${
                        paymentMethod === method
                          ? 'border-[#16423C] bg-[#16423C]/5 text-[#171614] font-medium'
                          : 'border-[#E4E0D8] bg-[#FAF9F7] text-[#5E5A52]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="accent-[#16423C]"
                      />
                      <span>{method}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2 text-xs text-[#5E5A52] mb-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsappUpdatesEnabled}
                  onChange={(e) => setWhatsappUpdatesEnabled(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[#16423C]"
                />
                <span>Send WhatsApp stage alerts from pickup through delivery.</span>
              </label>

              {Object.keys(errors).length > 0 && (
                <p role="alert" className="text-xs text-[#B42318] mb-4">
                  Please review the highlighted fields above before confirming your pickup.
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
              >
                Confirm Order &amp; Schedule Pickup
              </button>
              <a
                href={buildWhatsappBookingInquiryUrl({
                  garmentSummary: isMultiCostumeOrder
                    ? bundleItems.map((i) => `${i.name} (${i.size})`).join(', ')
                    : `${selectedCategory.name}${quantity > 1 ? ` x ${quantity}` : ''}`,
                  totalInr: pricing.totalAmount,
                  city,
                  stitchMode,
                  isExpress,
                })}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="booking-whatsapp-inquiry-btn"
                className="mt-2.5 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#16423C] bg-[#EDF5F2] border border-[#CFE2DC] hover:bg-[#16423C] hover:text-white rounded-md transition-colors"
              >
                <MessageSquareText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Need Help? Ask Studio on WhatsApp
              </a>
              <p className="text-[11px] text-[#5E5A52] text-center mt-3">
                Free 7-day alteration support included with every stitched garment.
              </p>
            </aside>
          </div>
        </form>
      </div>

      {measurementGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visual Measurement Guide"
          data-testid="booking-measurement-guide-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#171614]/60 p-4 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMeasurementGuideOpen(false);
            }
          }}
        >
          <div className="relative w-full max-w-[1040px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E4E0D8] shadow-2xl p-6 sm:p-8">
            <button
              type="button"
              aria-label="Close visual measurement guide"
              data-testid="booking-close-measurement-guide-btn"
              onClick={() => setMeasurementGuideOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-md text-[#5E5A52] hover:text-[#171614] hover:bg-[#F2F0EC] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <MeasurementGuideSection
              variant="modal"
              onCloseModal={() => setMeasurementGuideOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
