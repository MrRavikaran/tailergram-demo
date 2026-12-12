import { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, MapPin, ShieldCheck, Star } from 'lucide-react';
import { CLIENT_STORIES, MEDIA_ASSETS } from '../data/seedData';
import type {
  AppView,
  Coupon,
  FabricSource,
  GarmentCategory,
  PaymentMethod,
  PortalRole,
  SelectedCostumeItem,
  StitchMode,
  SupportTicket,
  TailoringOrder,
} from '../types/tailergram';
import {
  type OrderStatusFilter,
  filterOrdersByStatus,
  formatINR,
  getStageMeta,
} from '../utils/tailergramLogic';
import { FaqSection } from './FaqSection';
import {
  HeroAssuranceModal,
  type HeroAssuranceModalMode,
} from './HeroAssuranceModal';
import { MeasurementGuideSection } from './MeasurementGuideSection';
import { MediaImage } from './MediaImage';
import { OrderProgressStepper } from './OrderProgressStepper';
import { ReadymadeCatalogueSection } from './ReadymadeCatalogueSection';

interface HomeViewProps {
  categories: GarmentCategory[];
  orders: TailoringOrder[];
  coupons: Coupon[];
  featuredOrder?: TailoringOrder;
  onStartBooking: (options?: {
    stitchMode?: StitchMode;
    categoryId?: string;
    fabricSource?: FabricSource;
    designStyle?: string;
    selectedCostumes?: SelectedCostumeItem[];
    paymentMethod?: PaymentMethod;
    couponCode?: string;
  }) => void;
  onNavigate: (view: AppView) => void;
  onTrackOrder?: (orderId: string) => void;
  onOpenAlterationDesk?: (orderId: string) => void;
  onCreateTicket?: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => void;
  onOpenPortal: (role: PortalRole) => void;
}

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Place Your Order',
    detail:
      'Choose new stitching or replicate a favorite garment, share measurements, and pick a pickup window.',
  },
  {
    num: '02',
    title: 'Doorstep Pickup',
    detail:
      'A verified pickup partner collects your fabric and reference garment right from your home with OTP confirmation.',
  },
  {
    num: '03',
    title: 'Master Tailor Match',
    detail:
      'Your order is assigned to a specialist tailor suited to the garment—shirts, blouses, suits, or ethnic wear.',
  },
  {
    num: '04',
    title: 'Crafted & Checked',
    detail:
      'Every piece is hand-cut, stitched, steam-pressed, and inspected against your exact measurement sheet.',
  },
  {
    num: '05',
    title: 'Doorstep Delivery',
    detail:
      'A dedicated delivery partner brings your finished garment on a wooden hanger in a breathable cotton bag.',
  },
  {
    num: '06',
    title: 'Fit Guarantee & Review',
    detail:
      'Try it comfortably at home, rate your tailor and delivery partner, and enjoy 7-day complimentary alterations.',
  },
];

export function HomeView({
  categories,
  orders,
  coupons,
  featuredOrder,
  onStartBooking,
  onNavigate,
  onTrackOrder,
  onOpenAlterationDesk,
  onCreateTicket,
  onOpenPortal,
}: HomeViewProps) {
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('recent');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [assuranceModal, setAssuranceModal] = useState<HeroAssuranceModalMode | null>(null);

  const liveHeroOrderId =
    orders.find((o) => o.id === 'TG1001')?.id ?? featuredOrder?.id ?? orders[0]?.id ?? 'TG1001';

  const filteredOrders = useMemo(
    () => filterOrdersByStatus(orders, statusFilter),
    [orders, statusFilter]
  );

  const activePreviewOrder = useMemo(() => {
    if (filteredOrders.length === 0) return null;
    return filteredOrders.find((order) => order.id === selectedOrderId) ?? filteredOrders[0];
  }, [filteredOrders, selectedOrderId]);

  const filterSummaryText =
    statusFilter === 'recent'
      ? `Showing ${filteredOrders.length} recent ${filteredOrders.length === 1 ? 'order' : 'orders'}`
      : statusFilter === 'in_progress'
        ? `Showing ${filteredOrders.length} in-progress ${filteredOrders.length === 1 ? 'order' : 'orders'}`
        : `Showing ${filteredOrders.length} completed ${filteredOrders.length === 1 ? 'order' : 'orders'}`;

  return (
    <div className="bg-[#FAF9F7]">
      {/* Section 1: Split Editorial Hero */}
      <section className="max-w-[1200px] mx-auto px-6 pt-10 pb-16 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="inline-flex items-center gap-3 text-xs uppercase tracking-[0.16em] font-medium text-[#9A6B2F] mb-5">
              <span className="w-7 h-[1.5px] bg-[#9A6B2F]" aria-hidden="true" />
              <span>Doorstep Bespoke Tailoring · Ghaziabad &amp; Delhi NCR</span>
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] leading-[1.06] tracking-tight text-[#171614] font-medium mb-6">
              Your Style,{' '}
              <em className="italic font-normal text-[#16423C]">Our Stitch</em> — Without Leaving
              Home.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#5E5A52] max-w-[54ch] mb-8">
              We collect your fabric or a well-fitting sample garment from your doorstep, match it
              with a vetted master tailor, and deliver the finished outfit pressed and ready to
              wear.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 mb-10">
              <button
                type="button"
                onClick={() => onStartBooking({ stitchMode: 'new_clothes' })}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md shadow-[0_8px_20px_-8px_rgba(22,66,60,0.55)] hover:shadow-[0_10px_24px_-8px_rgba(22,66,60,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Book Doorstep Pickup
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onStartBooking({ stitchMode: 'like_old_clothes' })}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#171614] bg-white border border-[#DCD6CB] hover:border-[#16423C] hover:text-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Stitch Like Old Clothes
              </button>
            </div>

            <div
              data-testid="hero-assurance-strip"
              className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-[#5E5A52] border-t border-dashed border-[#D8D1C5] pt-6"
            >
              <button
                type="button"
                data-testid="hero-alterations-btn"
                onClick={() => setAssuranceModal('alterations')}
                className="text-[#171614] hover:text-[#16423C] font-medium underline decoration-[#D8D1C5] hover:decoration-[#16423C] underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
              >
                Free 7-day alterations
              </button>
              <span aria-hidden="true" className="text-[#9A6B2F]">
                ·
              </span>
              <button
                type="button"
                data-testid="hero-payments-btn"
                onClick={() => setAssuranceModal('payments')}
                className="text-[#171614] hover:text-[#16423C] font-medium underline decoration-[#D8D1C5] hover:decoration-[#16423C] underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
              >
                UPI &amp; Cash on Delivery
              </button>
              <span aria-hidden="true" className="text-[#9A6B2F]">
                ·
              </span>
              <button
                type="button"
                data-testid="hero-track-live-btn"
                onClick={() =>
                  onTrackOrder ? onTrackOrder(liveHeroOrderId) : onNavigate('track')
                }
                className="text-[#16423C] font-medium underline underline-offset-4 hover:text-[#10322D] whitespace-nowrap cursor-pointer"
              >
                Track live order #{liveHeroOrderId}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[340px] lg:min-h-[470px] rounded-2xl overflow-hidden border border-[#DCD6CB] bg-[#F2F0EC] shadow-[0_24px_54px_-28px_rgba(22,66,60,0.35)]">
              <MediaImage
                src={MEDIA_ASSETS.heroMasterTailor}
                alt="Master tailor chalking bespoke suiting wool on an oak cutting table"
                fallbackTitle="Master Tailor Studio"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#112A26]/85 via-[#112A26]/35 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 px-6 py-4 flex items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#E2BC82] font-medium">
                    Tailergram Master Atelier
                  </p>
                  <p className="text-sm text-[#FAF9F7] font-medium mt-0.5">
                    Hand-chalked patterns · Steam-pressed doorstep delivery
                  </p>
                </div>
                <span className="hidden sm:inline-block font-mono text-xs text-[#E2BC82] tabular-nums shrink-0">
                  4.9 / 5 Fit
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-column studio promise strip below hero split */}
        <div className="mt-14 pt-8 border-t border-dashed border-[#D8D1C5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16423C] tabular-nums">₹500</p>
            <p className="text-sm font-semibold text-[#171614] mt-1">Starting Stitching Price</p>
            <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">
              Transparent pricing upfront with itemized pickup &amp; delivery charges.
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16423C] tabular-nums">9 Stages</p>
            <p className="text-sm font-semibold text-[#171614] mt-1">Live Visual Tracking</p>
            <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">
              Follow every milestone from Cloth Picked Up through Quality Check to Delivery.
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16423C] tabular-nums">4–5 Days</p>
            <p className="text-sm font-semibold text-[#171614] mt-1">Standard Turnaround</p>
            <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">
              Optional 48-hour express tailoring for weddings and urgent events.
            </p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[#16423C] tabular-nums">4 Portals</p>
            <p className="text-sm font-semibold text-[#171614] mt-1">Complete Marketplace</p>
            <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">
              Dedicated dashboards for Customers, Tailors, Delivery Partners, and Admin.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Two Ways to Stitch + Featured Garment Collection */}
      <section className="border-t border-[#E4E0D8] bg-white py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] font-medium text-[#9A6B2F] mb-2">
                Tailoring Catalogue
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171614]">
                Choose How You Want Your Garment Stitched
              </h2>
            </div>
            <p className="text-sm text-[#5E5A52] max-w-[44ch]">
              Provide your own cloth or select curated Tailergram fabrics. Every order includes
              OTP-verified pickup and delivery.
            </p>
          </div>

          {/* Two Core Customer Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
            <div className="relative overflow-hidden p-7 rounded-xl border border-[#E4E0D8] bg-[#FAF9F7] hover:border-[#16423C]/45 hover:shadow-[0_14px_34px_-18px_rgba(22,66,60,0.2)] transition-all flex flex-col justify-between">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-[#16423C]" aria-hidden="true" />
              <div>
                <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#16423C] mb-2">
                  Option 01
                </p>
                <h3 className="font-editorial text-2xl font-medium text-[#171614] mb-3">
                  Stitch New Clothes
                </h3>
                <p className="text-sm text-[#5E5A52] leading-relaxed mb-5">
                  Ideal when you have fresh fabric ready or want us to supply premium cotton,
                  linen, or raw silk. Share your saved measurements, collar or neckline
                  preferences, and optional design photos.
                </p>
                <ul className="space-y-2 text-sm text-[#171614] mb-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#16423C] shrink-0" aria-hidden="true" />
                    Full body measurement sheet saved for effortless reorders
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#16423C] shrink-0" aria-hidden="true" />
                    Provide your own cloth or select Tailergram fabrics
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onStartBooking({ stitchMode: 'new_clothes' })}
                className="self-start inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start New Stitch Order
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative overflow-hidden p-7 rounded-xl border border-[#E4E0D8] bg-[#FAF9F7] hover:border-[#9A6B2F]/55 hover:shadow-[0_14px_34px_-18px_rgba(154,107,47,0.2)] transition-all flex flex-col justify-between">
              <div className="absolute inset-x-0 top-0 h-[2px] bg-[#9A6B2F]" aria-hidden="true" />
              <div>
                <p className="text-xs uppercase tracking-[0.14em] font-semibold text-[#9A6B2F] mb-2">
                  Option 02
                </p>
                <h3 className="font-editorial text-2xl font-medium text-[#171614] mb-3">
                  Stitch Like Old Clothes
                </h3>
                <p className="text-sm text-[#5E5A52] leading-relaxed mb-5">
                  No measuring tape required. Hand over a favorite shirt, blouse, trouser, or kurta
                  that fits you effortlessly. Our master tailor mirrors the exact fit in your new
                  fabric and returns your original piece untouched.
                </p>
                <ul className="space-y-2 text-sm text-[#171614] mb-6">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#16423C] shrink-0" aria-hidden="true" />
                    Sample garment tagged, insured, and returned separately
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#16423C] shrink-0" aria-hidden="true" />
                    Request small tweaks like looser sleeves or longer hem
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() =>
                  onStartBooking({
                    stitchMode: 'like_old_clothes',
                    categoryId: 'sample_replica',
                  })
                }
                className="self-start inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#171614] bg-white border border-[#DCD6CB] hover:border-[#16423C] hover:text-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Send a Reference Sample
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive Readymade Costumes & All-Category Clothes Catalogue */}
          <ReadymadeCatalogueSection
            categories={categories}
            onSelectForStitching={(selection) => onStartBooking(selection)}
          />
        </div>
      </section>

      {/* Section 3: Live 9-Stage Progress Stepper Preview + Doorstep Craft + Human Stories */}
      <section className="border-t border-[#E4E0D8] bg-[#FAF9F7] py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          {/* Interactive Live Orders Filter + 9-Stage Progress Preview */}
          <div
            data-testid="home-orders-section"
            className="mb-16 p-6 sm:p-8 rounded-2xl bg-white border border-[#E4E0D8] shadow-[0_16px_40px_-28px_rgba(23,22,20,0.2)]"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 pb-5 border-b border-dashed border-[#E4E0D8]">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] font-medium text-[#9A6B2F] mb-1.5">
                  Transparent From Pickup to Delivery
                  {activePreviewOrder ? ` · Viewing Order #${activePreviewOrder.id}` : ''}
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171614]">
                  Follow Every Stitch Across 9 Live Stages
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="home-order-filter"
                    className="text-xs font-medium text-[#5E5A52] whitespace-nowrap"
                  >
                    Filter orders
                  </label>
                  <div className="relative">
                    <select
                      id="home-order-filter"
                      data-testid="home-order-filter"
                      aria-label="Filter orders by status"
                      value={statusFilter}
                      onChange={(e) => {
                        const nextFilter = e.target.value as OrderStatusFilter;
                        setStatusFilter(nextFilter);
                      }}
                      className="appearance-none bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] focus:border-[#16423C] focus:outline-none rounded-md pl-3 pr-8 py-2 text-xs sm:text-sm font-medium text-[#171614] transition-colors cursor-pointer"
                    >
                      <option value="recent">Recent</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                    <ChevronDown
                      className="w-3.5 h-3.5 text-[#5E5A52] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    activePreviewOrder && onTrackOrder
                      ? onTrackOrder(activePreviewOrder.id)
                      : onNavigate('track')
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#16423C] hover:text-[#10322D] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Full Tracker
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 mb-4">
              <p
                data-testid="home-orders-count"
                className="text-xs font-medium text-[#5E5A52] tabular-nums"
              >
                {filterSummaryText}
              </p>
              {filteredOrders.length > 1 && (
                <p className="text-xs text-[#5E5A52]">
                  Select an order below to inspect its 9-stage progress
                </p>
              )}
            </div>

            {filteredOrders.length > 0 ? (
              <>
                <div
                  data-testid="home-orders-list"
                  className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6"
                >
                  {filteredOrders.map((order) => {
                    const stageMeta = getStageMeta(order.currentStage);
                    const isSelected = activePreviewOrder?.id === order.id;
                    const isCompleted = order.currentStage === 'delivered';

                    return (
                      <button
                        key={order.id}
                        type="button"
                        data-testid={`home-order-card-${order.id}`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedOrderId(order.id)}
                        className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#16423C] bg-[#FAF9F7] ring-1 ring-[#16423C]'
                            : 'border-[#E4E0D8] bg-white hover:border-[#16423C]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-xs font-semibold text-[#16423C] tabular-nums">
                            #{order.id}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              isCompleted ? 'text-[#16423C]' : 'text-[#9A6B2F]'
                            }`}
                          >
                            {isCompleted ? 'Completed · Delivered' : `In Progress · ${stageMeta.label}`}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="text-sm font-semibold text-[#171614] truncate">
                            {order.garmentName}
                            {order.quantity > 1 ? ` × ${order.quantity}` : ''}
                          </p>
                          <span className="font-mono text-xs font-semibold text-[#171614] tabular-nums shrink-0">
                            {formatINR(order.pricing.totalAmount)}
                          </span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E5A52]">
                          <span>
                            {order.customerName} · {order.city}
                          </span>
                          <span className="font-mono tabular-nums">
                            {order.createdAt.split(',')[0]} · Step {stageMeta.stepNumber}/9
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activePreviewOrder && (
                  <div className="pt-6 border-t border-[#E4E0D8]">
                    <OrderProgressStepper
                      key={activePreviewOrder.id}
                      orderId={activePreviewOrder.id}
                      currentStage={activePreviewOrder.currentStage}
                      stageHistory={activePreviewOrder.stageHistory}
                      expectedDeliveryDate={activePreviewOrder.expectedDeliveryDate}
                      compact
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="py-10 px-4 text-center rounded-lg border border-dashed border-[#E4E0D8] bg-[#FAF9F7]">
                <p className="text-sm font-medium text-[#171614]">
                  No orders match the selected status filter yet.
                </p>
                <p className="text-xs text-[#5E5A52] mt-1 mb-4">
                  Switch back to Recent orders or book a new doorstep pickup to see live tracking.
                </p>
                <button
                  type="button"
                  onClick={() => setStatusFilter('recent')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
                >
                  Show Recent Orders
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch mb-16">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#DCD6CB] bg-[#F2F0EC] shadow-[0_20px_44px_-26px_rgba(22,66,60,0.28)]">
                <MediaImage
                  src={MEDIA_ASSETS.doorstepDelivery}
                  alt="Delivery partner handing a pressed garment bag on a wooden hanger to a customer at their doorway"
                  fallbackTitle="Doorstep Pickup & Delivery"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs uppercase tracking-[0.16em] font-medium text-[#9A6B2F] mb-2">
                End-to-End Human Craft
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171614] mb-4">
                How Tailergram Works From Doorstep to Wardrobe
              </h2>
              <p className="text-sm sm:text-base text-[#5E5A52] leading-relaxed mb-6">
                Separate pickup and delivery partners ensure fast handovers while your master
                tailor focuses purely on fit and stitch quality—so you never spend an afternoon
                visiting a crowded market.
              </p>
              <div className="flex flex-wrap items-center gap-6 text-sm font-medium text-[#171614]">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                  OTP-secured handover
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                  Live route tracking
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8 pb-16 border-b border-dashed border-[#D8D1C5]">
            {WORKFLOW_STEPS.map((step) => (
              <div key={step.num} className="pt-4 border-t border-[#E4E0D8]">
                <p className="font-mono text-xs font-semibold text-[#9A6B2F] mb-2">{step.num}</p>
                <h3 className="text-base font-semibold text-[#171614] mb-2">{step.title}</h3>
                <p className="text-sm text-[#5E5A52] leading-relaxed">{step.detail}</p>
              </div>
            ))}
          </div>

          {/* Client Stories */}
          <div className="pt-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] font-medium text-[#9A6B2F] mb-1.5">
                  Verified Customer Stories
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171614]">
                  Trusted for Daily Workwear &amp; Family Occasions
                </h2>
              </div>
              <p className="text-sm text-[#5E5A52] tabular-nums">
                4.9 / 5 average fit rating · 1,250+ customers served
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {CLIENT_STORIES.map((story) => (
                <figure
                  key={story.name}
                  className="p-6 rounded-xl bg-white border border-[#E4E0D8] hover:border-[#CFC8BC] hover:shadow-[0_14px_32px_-20px_rgba(23,22,20,0.18)] transition-all flex flex-col justify-between gap-5"
                >
                  <div>
                    <div
                      className="flex items-center gap-1 text-[#9A6B2F] mb-3"
                      aria-label="5 out of 5 stars"
                    >
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <blockquote className="text-sm text-[#171614] leading-relaxed">
                      &ldquo;{story.quote}&rdquo;
                    </blockquote>
                  </div>
                  <figcaption className="pt-4 border-t border-dashed border-[#E4E0D8]">
                    <p className="text-sm font-semibold text-[#171614]">{story.name}</p>
                    <p className="text-xs text-[#5E5A52] mt-0.5">{story.role}</p>
                    <p className="text-xs font-medium text-[#16423C] mt-2">{story.outcome}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          {/* 4-Portal Ecosystem Signature Showcase Band */}
          <div className="mt-16 p-2.5 rounded-2xl bg-[#16423C] shadow-[0_24px_48px_-24px_rgba(17,42,38,0.5)]">
            <div className="p-6 sm:p-8 rounded-xl border border-dashed border-[#366A62]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-[#E2BC82] mb-2">
                    The Tailergram Ecosystem
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#FAF9F7] mb-1.5">
                    Explore All Four Tailergram Portals
                  </h2>
                  <p className="text-sm text-[#D8E5E1] max-w-[56ch] leading-relaxed">
                    Switch seamlessly between Customer, Master Tailor, Delivery Partner, and Master
                    Admin dashboards—or configure your city launch plan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPortal('customer')}
                    className="px-4 py-2.5 text-xs font-medium text-[#FAF9F7] bg-[#10322D]/70 border border-[#3B6F67] hover:bg-[#FAF9F7] hover:text-[#16423C] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Customer Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPortal('tailor')}
                    className="px-4 py-2.5 text-xs font-medium text-[#FAF9F7] bg-[#10322D]/70 border border-[#3B6F67] hover:bg-[#FAF9F7] hover:text-[#16423C] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Tailor Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPortal('delivery')}
                    className="px-4 py-2.5 text-xs font-medium text-[#FAF9F7] bg-[#10322D]/70 border border-[#3B6F67] hover:bg-[#FAF9F7] hover:text-[#16423C] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Delivery Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenPortal('admin')}
                    className="px-4 py-2.5 text-xs font-semibold text-[#112A26] bg-[#E2BC82] hover:bg-[#ECCB97] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Admin Console
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Interactive Visual Measurement Guide */}
      <MeasurementGuideSection onStartBooking={onStartBooking} />

      {/* Section 5: Frequently Asked Questions & Direct Studio Desk */}
      <FaqSection onStartBooking={onStartBooking} />

      <HeroAssuranceModal
        mode={assuranceModal}
        orders={orders}
        coupons={coupons}
        onClose={() => setAssuranceModal(null)}
        onCreateTicket={(ticket) => {
          onCreateTicket?.(ticket);
        }}
        onOpenAlterationDesk={(orderId) => {
          if (onOpenAlterationDesk) {
            onOpenAlterationDesk(orderId);
          } else if (onTrackOrder) {
            onTrackOrder(orderId);
          } else {
            onNavigate('track');
          }
        }}
        onBookWithPayment={(paymentMethod, couponCode) => {
          onStartBooking({ stitchMode: 'new_clothes', paymentMethod, couponCode });
        }}
      />
    </div>
  );
}
