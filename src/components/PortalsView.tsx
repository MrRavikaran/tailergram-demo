import { type FormEvent, useState } from 'react';
import {
  Check,
  KeyRound,
  Lock,
  Navigation,
  Package,
  Phone,
  Scissors,
  Shield,
  Truck,
  Unlock,
  User,
} from 'lucide-react';
import type {
  DeliveryPartnerProfile,
  GarmentCategory,
  OrderStageId,
  PortalRole,
  SupportTicket,
  TailoringOrder,
  TailorProfile,
} from '../types/tailergram';
import {
  MASTER_ADMIN_DEFAULT_PIN,
  buildGoogleMapsRouteUrl,
  calculateCommissionMetrics,
  formatINR,
  getStageMeta,
  isValidAdminPinFormat,
  verifyAdminPin,
} from '../utils/tailergramLogic';
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { DeliveryAnalyticsPanel } from './DeliveryAnalyticsPanel';
import { TailorEarningsChart } from './TailorEarningsChart';

interface PortalsViewProps {
  activeRole: PortalRole;
  onSelectRole: (role: PortalRole) => void;
  orders: TailoringOrder[];
  tailors: TailorProfile[];
  deliveryPartners: DeliveryPartnerProfile[];
  categories: GarmentCategory[];
  tickets: SupportTicket[];
  commissionPercent: number;
  onUpdateCommissionPercent: (value: number) => void;
  onAdvanceStage: (orderId: string, nextStage: OrderStageId, note: string) => void;
  onAssignPartners: (
    orderId: string,
    assignments: { pickupPartnerId?: string; tailorId?: string; deliveryPartnerId?: string }
  ) => void;
  onUpdateTailorStatus: (tailorId: string, status: TailorProfile['status']) => void;
  onRegisterTailor: (tailor: Omit<TailorProfile, 'id' | 'rating' | 'completedOrders' | 'status'>) => void;
  onUpdateDeliveryStatus: (partnerId: string, status: DeliveryPartnerProfile['status']) => void;
  onRegisterDeliveryPartner: (
    partner: Omit<DeliveryPartnerProfile, 'id' | 'rating' | 'completedTrips' | 'status'>
  ) => void;
  onUpdateCategoryPrice: (categoryId: string, newPrice: number) => void;
  onRefundOrder: (orderId: string) => void;
  onResolveTicket: (ticketId: string) => void;
  onTrackOrder: (orderId: string) => void;
  onBookNewOrder: () => void;
}

const ROLE_TABS: { id: PortalRole; label: string; subtitle: string }[] = [
  { id: 'customer', label: 'Customer Panel', subtitle: 'Orders, measurements & invoices' },
  { id: 'tailor', label: 'Tailor Panel', subtitle: 'Assigned jobs, charts & earnings' },
  { id: 'delivery', label: 'Delivery Partner', subtitle: 'Doorstep pickups & deliveries' },
  { id: 'admin', label: 'Master Admin', subtitle: 'Dispatch, approvals & finance' },
];

export function PortalsView({
  activeRole,
  onSelectRole,
  orders,
  tailors,
  deliveryPartners,
  categories,
  tickets,
  commissionPercent,
  onUpdateCommissionPercent,
  onAdvanceStage,
  onAssignPartners,
  onUpdateTailorStatus,
  onRegisterTailor,
  onUpdateDeliveryStatus,
  onRegisterDeliveryPartner,
  onUpdateCategoryPrice,
  onRefundOrder,
  onResolveTicket,
  onTrackOrder,
  onBookNewOrder,
}: PortalsViewProps) {
  // Tailor registration form
  const [showTailorReg, setShowTailorReg] = useState(false);
  const [tailorRegNotice, setTailorRegNotice] = useState('');
  const [tailorName, setTailorName] = useState('');
  const [tailorCity, setTailorCity] = useState('Ghaziabad');
  const [tailorYears, setTailorYears] = useState(8);
  const [tailorSkills, setTailorSkills] = useState('Shirts, Kurtas, Blouses');
  const [tailorWorkMode, setTailorWorkMode] = useState<TailorProfile['workMode']>('Home & Workshop');
  const [tailorPhone, setTailorPhone] = useState('');

  // Delivery partner registration form
  const [showDeliveryReg, setShowDeliveryReg] = useState(false);
  const [deliveryRegNotice, setDeliveryRegNotice] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [partnerZone, setPartnerZone] = useState('');
  const [partnerVehicle, setPartnerVehicle] = useState('');
  const [partnerRoleType, setPartnerRoleType] =
    useState<DeliveryPartnerProfile['roleType']>('Both Pickup & Delivery');
  const [partnerPhone, setPartnerPhone] = useState('');

  // Active tailor & delivery partner selectors for demo switching
  const approvedTailors = tailors.filter((t) => t.status === 'Approved');
  const approvedDelivery = deliveryPartners.filter((d) => d.status === 'Approved');
  const [selectedTailorId, setSelectedTailorId] = useState<string>(
    approvedTailors[0]?.id || tailors[0]?.id || ''
  );
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string>(
    approvedDelivery[0]?.id || deliveryPartners[0]?.id || ''
  );

  // Admin price editor & commission draft state
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [commissionDraft, setCommissionDraft] = useState<string | null>(null);

  // Master Admin PIN Lock state (session-scoped unlock + owner-customizable PIN)
  const [adminPin, setAdminPin] = useState<string>(() => {
    try {
      const stored = localStorage.getItem('tailergram_admin_pin_v1');
      return stored && isValidAdminPinFormat(stored) ? stored : MASTER_ADMIN_DEFAULT_PIN;
    } catch {
      return MASTER_ADMIN_DEFAULT_PIN;
    }
  });
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('tailergram_admin_unlocked_v1') === '1';
    } catch {
      return false;
    }
  });
  const [pinAttempt, setPinAttempt] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [showChangePin, setShowChangePin] = useState<boolean>(false);
  const [newPinDraft, setNewPinDraft] = useState<string>('');
  const [pinUpdateMessage, setPinUpdateMessage] = useState<string>('');

  const handleAdminUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (verifyAdminPin(pinAttempt, adminPin)) {
      setAdminUnlocked(true);
      setPinAttempt('');
      setPinError('');
      try {
        sessionStorage.setItem('tailergram_admin_unlocked_v1', '1');
      } catch {
        // ignore storage errors
      }
    } else {
      setPinError('Incorrect Master Admin PIN. Check your 4-digit studio PIN and try again.');
    }
  };

  const handleAdminLock = () => {
    setAdminUnlocked(false);
    setShowChangePin(false);
    setPinUpdateMessage('');
    try {
      sessionStorage.removeItem('tailergram_admin_unlocked_v1');
    } catch {
      // ignore storage errors
    }
  };

  const handleSaveNewPin = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newPinDraft.trim();
    if (!isValidAdminPinFormat(cleaned)) {
      setPinUpdateMessage('PIN must be 4 to 6 numeric digits.');
      return;
    }
    setAdminPin(cleaned);
    setNewPinDraft('');
    setShowChangePin(false);
    setPinUpdateMessage('Master Admin PIN updated for this browser.');
    try {
      localStorage.setItem('tailergram_admin_pin_v1', cleaned);
    } catch {
      // ignore storage errors
    }
  };

  const financials = calculateCommissionMetrics(orders);

  const handleTailorSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!tailorName.trim() || !tailorPhone.trim()) return;
    onRegisterTailor({
      name: tailorName.trim(),
      city: tailorCity.trim() || 'Ghaziabad',
      workMode: tailorWorkMode,
      experienceYears: Math.max(1, tailorYears),
      specialties: tailorSkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      phone: tailorPhone.trim(),
    });
    setTailorName('');
    setTailorPhone('');
    setShowTailorReg(false);
    setTailorRegNotice(
      'Application submitted! It is now queued in the Master Admin Console for approval.'
    );
  };

  const handleDeliverySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim() || !partnerZone.trim()) return;
    onRegisterDeliveryPartner({
      name: partnerName.trim(),
      city: 'Ghaziabad',
      zone: partnerZone.trim(),
      roleType: partnerRoleType,
      vehicle: partnerVehicle.trim() || 'Electric Scooter',
      phone: partnerPhone.trim() || '+91 98000 00000',
    });
    setPartnerName('');
    setPartnerZone('');
    setPartnerVehicle('');
    setPartnerPhone('');
    setShowDeliveryReg(false);
    setDeliveryRegNotice(
      'Partner application submitted! It is now queued in the Master Admin Console for approval.'
    );
  };

  const currentTailor =
    approvedTailors.find((t) => t.id === selectedTailorId) ?? approvedTailors[0];
  const tailorOrders = orders.filter((o) => o.tailorId === currentTailor?.id);
  const tailorEarnings = tailorOrders.reduce((sum, o) => sum + o.pricing.tailorPayout, 0);

  const currentPartner =
    approvedDelivery.find((d) => d.id === selectedDeliveryId) ?? approvedDelivery[0];
  const pickupTasks = orders.filter(
    (o) =>
      o.pickupPartnerId === currentPartner?.id &&
      (o.currentStage === 'pickup_assigned' || o.currentStage === 'order_placed')
  );
  const deliveryTasks = orders.filter(
    (o) =>
      o.deliveryPartnerId === currentPartner?.id &&
      (o.currentStage === 'ready_for_delivery' || o.currentStage === 'out_for_delivery')
  );
  const partnerEarnings =
    orders.filter(
      (o) =>
        (o.pickupPartnerId === currentPartner?.id && o.currentStage !== 'order_placed') ||
        (o.deliveryPartnerId === currentPartner?.id && o.currentStage === 'delivered')
    ).length * 45;

  return (
    <div className="bg-[#FAF9F7] min-h-screen py-8 sm:py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Header & 4-Role Segmented Switcher */}
        <div className="mb-8">
          <p className="text-sm text-[#5E5A52] mb-1">Complete 4-Panel Marketplace Operations</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171614] mb-5">
            Tailergram Role Portals
          </h1>

          <div
            role="tablist"
            aria-label="Tailergram Role Panels"
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 bg-[#EFECE5] rounded-xl"
          >
            {ROLE_TABS.map((tab) => {
              const isActive = activeRole === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectRole(tab.id)}
                  className={`text-left px-4 py-3 rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#171614] shadow-sm'
                      : 'text-[#5E5A52] hover:text-[#171614]'
                  }`}
                >
                  <span className="block text-sm font-semibold whitespace-nowrap">
                    {tab.label}
                  </span>
                  <span className="block text-xs text-[#5E5A52] mt-0.5 truncate">
                    {tab.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 1. CUSTOMER PORTAL */}
        {activeRole === 'customer' && (
          <div className="space-y-6">
            <div className="p-6 rounded-xl bg-white border border-[#E4E0D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#16423C]/10 text-[#16423C] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#171614]">Customer Dashboard</h2>
                  <p className="text-xs text-[#5E5A52]">
                    Manage active tailoring orders, track all 9 stages, and view transparent billing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onBookNewOrder}
                className="self-start sm:self-auto px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                + Place New Order
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {orders.map((order) => {
                const stage = getStageMeta(order.currentStage);
                return (
                  <article
                    key={order.id}
                    className="p-6 rounded-xl bg-white border border-[#E4E0D8] flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-3 mb-2">
                        <h3 className="font-mono text-base font-semibold text-[#171614]">
                          #{order.id} · {order.garmentName}
                        </h3>
                        <span className="font-mono text-sm font-semibold text-[#171614] tabular-nums">
                          {formatINR(order.pricing.totalAmount)}
                        </span>
                      </div>
                      <p className="text-xs text-[#5E5A52] mb-3">
                        {order.customerName} · Qty {order.quantity} ·{' '}
                        {order.stitchMode === 'like_old_clothes'
                          ? 'Sample Replica'
                          : 'New Custom Stitch'}{' '}
                        · {order.paymentMethod}
                      </p>
                      <p className="text-sm text-[#16423C] font-medium">
                        Stage {stage.stepNumber}/9: {stage.label}
                      </p>
                      <p className="text-xs text-[#5E5A52] mt-1">
                        Expected delivery: {order.expectedDeliveryDate} · Pickup OTP:{' '}
                        <span className="font-mono text-[#171614]">{order.pickupOtp}</span>
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#E4E0D8] flex items-center justify-between gap-3">
                      <span className="text-xs text-[#5E5A52]">{order.paymentStatus}</span>
                      <button
                        type="button"
                        onClick={() => onTrackOrder(order.id)}
                        className="text-xs font-medium text-[#16423C] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Open 9-Stage Stepper →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. TAILOR PORTAL */}
        {activeRole === 'tailor' && (
          <div className="space-y-6">
            <div className="p-6 rounded-xl bg-white border border-[#E4E0D8] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#16423C]/10 text-[#16423C] flex items-center justify-center shrink-0">
                  <Scissors className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#171614]">
                    Master Tailor Workspace
                  </h2>
                  <p className="text-xs text-[#5E5A52]">
                    View assigned measurements, advance stitching &amp; quality check stages, and track earnings.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="active-tailor-select" className="sr-only">
                  Switch active tailor account
                </label>
                <select
                  id="active-tailor-select"
                  value={selectedTailorId}
                  onChange={(e) => setSelectedTailorId(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                >
                  {approvedTailors.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.city})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowTailorReg((prev) => !prev)}
                  className="px-3.5 py-2 text-xs font-medium text-[#16423C] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md whitespace-nowrap cursor-pointer"
                >
                  {showTailorReg ? 'Close Form' : 'Register New Tailor'}
                </button>
              </div>
            </div>

            {tailorRegNotice && (
              <div
                role="status"
                className="px-4 py-3 rounded-lg bg-[#EDF5F2] border border-[#CFE2DC] text-xs font-medium text-[#16423C]"
              >
                {tailorRegNotice}
              </div>
            )}

            {showTailorReg && (
              <form
                onSubmit={handleTailorSubmit}
                className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-4"
              >
                <h3 className="text-base font-semibold text-[#171614]">
                  Tailor Partner Registration
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="reg-tailor-name" className="block text-xs font-medium mb-1">
                      Tailor / Studio Name
                    </label>
                    <input
                      id="reg-tailor-name"
                      type="text"
                      required
                      value={tailorName}
                      onChange={(e) => setTailorName(e.target.value)}
                      placeholder="e.g., Master Harish Bespoke"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-tailor-city" className="block text-xs font-medium mb-1">
                      City
                    </label>
                    <input
                      id="reg-tailor-city"
                      type="text"
                      value={tailorCity}
                      onChange={(e) => setTailorCity(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-tailor-phone" className="block text-xs font-medium mb-1">
                      Mobile Number
                    </label>
                    <input
                      id="reg-tailor-phone"
                      type="tel"
                      required
                      value={tailorPhone}
                      onChange={(e) => setTailorPhone(e.target.value)}
                      placeholder="+91 98390 55411"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-tailor-exp" className="block text-xs font-medium mb-1">
                      Experience (Years)
                    </label>
                    <input
                      id="reg-tailor-exp"
                      type="number"
                      min={1}
                      value={tailorYears}
                      onChange={(e) => setTailorYears(Number(e.target.value) || 1)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-tailor-mode" className="block text-xs font-medium mb-1">
                      Work Setup
                    </label>
                    <select
                      id="reg-tailor-mode"
                      value={tailorWorkMode}
                      onChange={(e) =>
                        setTailorWorkMode(e.target.value as TailorProfile['workMode'])
                      }
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                    >
                      <option value="Home Studio">Home Studio</option>
                      <option value="Workshop">Workshop</option>
                      <option value="Home & Workshop">Home &amp; Workshop</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-tailor-skills" className="block text-xs font-medium mb-1">
                      Skills (comma separated)
                    </label>
                    <input
                      id="reg-tailor-skills"
                      type="text"
                      value={tailorSkills}
                      onChange={(e) => setTailorSkills(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md cursor-pointer"
                >
                  Submit Application for Admin Approval
                </button>
              </form>
            )}

            {/* Tailor Earnings Strip */}
            {currentTailor && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                  <p className="text-xs text-[#5E5A52]">Assigned Active Orders</p>
                  <p className="font-mono text-2xl font-semibold text-[#171614] tabular-nums mt-1">
                    {tailorOrders.length}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                  <p className="text-xs text-[#5E5A52]">Tailor Share ({100 - commissionPercent}%)</p>
                  <p className="font-mono text-2xl font-semibold text-[#16423C] tabular-nums mt-1">
                    {formatINR(tailorEarnings)}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                  <p className="text-xs text-[#5E5A52]">Specialties &amp; Rating</p>
                  <p className="text-sm font-semibold text-[#171614] mt-1">
                    {currentTailor.rating} ★ · {currentTailor.experienceYears} yrs ·{' '}
                    {currentTailor.workMode}
                  </p>
                </div>
              </div>
            )}

            {/* Recharts Visual Earnings Breakdown */}
            <TailorEarningsChart
              orders={orders}
              tailors={tailors}
              selectedTailor={currentTailor}
              commissionPercent={commissionPercent}
            />

            {/* Assigned Orders with Actionable Stage Buttons */}
            <div className="space-y-4">
              {tailorOrders.length === 0 ? (
                <div className="p-8 rounded-xl bg-white border border-[#E4E0D8] text-center text-sm text-[#5E5A52]">
                  No garments are assigned to this tailor right now. Assign one from the Admin Console.
                </div>
              ) : (
                tailorOrders.map((order) => {
                  const stage = getStageMeta(order.currentStage);
                  return (
                    <article
                      key={order.id}
                      className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h3 className="font-mono text-base font-semibold text-[#171614]">
                            #{order.id} · {order.garmentName} × {order.quantity}
                          </h3>
                          <p className="text-xs text-[#5E5A52] mt-0.5">
                            Customer: {order.customerName} · Due {order.expectedDeliveryDate} ·
                            Tailor Payout:{' '}
                            <span className="font-mono font-semibold text-[#16423C]">
                              {formatINR(order.pricing.tailorPayout)}
                            </span>
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#16423C]">
                          Current Stage: {stage.stepNumber}. {stage.label}
                        </span>
                      </div>

                      <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                        <div>
                          <span className="text-[#5E5A52] block">Shoulder</span>
                          <span className="font-mono font-medium text-[#171614]">
                            {order.measurements.shoulder || 'From sample'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5E5A52] block">Chest / Bust</span>
                          <span className="font-mono font-medium text-[#171614]">
                            {order.measurements.chest || 'From sample'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5E5A52] block">Waist</span>
                          <span className="font-mono font-medium text-[#171614]">
                            {order.measurements.waist || 'From sample'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5E5A52] block">Sleeve</span>
                          <span className="font-mono font-medium text-[#171614]">
                            {order.measurements.sleeveLength || 'From sample'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#5E5A52] block">Fit</span>
                          <span className="font-medium text-[#171614]">
                            {order.measurements.fitPreference}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[#5E5A52]">
                        Style &amp; Notes: {order.designStyle}
                        {order.sampleUploads.specialInstructions
                          ? ` — ${order.sampleUploads.specialInstructions}`
                          : ''}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E4E0D8]">
                        {order.currentStage === 'tailor_assigned' && (
                          <button
                            type="button"
                            onClick={() =>
                              onAdvanceStage(
                                order.id,
                                'stitching',
                                `${currentTailor?.name} started cutting and stitching.`
                              )
                            }
                            className="px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md cursor-pointer"
                          >
                            Start Stitching
                          </button>
                        )}
                        {order.currentStage === 'stitching' && (
                          <button
                            type="button"
                            onClick={() =>
                              onAdvanceStage(
                                order.id,
                                'quality_check',
                                'Stitching finished; checking seams, buttonholes, and measurement tolerances.'
                              )
                            }
                            className="px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md cursor-pointer"
                          >
                            Move to Quality Check
                          </button>
                        )}
                        {order.currentStage === 'quality_check' && (
                          <button
                            type="button"
                            onClick={() =>
                              onAdvanceStage(
                                order.id,
                                'ready_for_delivery',
                                'Passed 12-point quality check and packed in breathable cotton hanger bag.'
                              )
                            }
                            className="px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md cursor-pointer"
                          >
                            Mark Ready for Delivery
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onTrackOrder(order.id)}
                          className="text-xs font-medium text-[#16423C] hover:underline underline-offset-4 cursor-pointer"
                        >
                          View Full 9-Stage Tracker →
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* 3. DELIVERY PARTNER PORTAL */}
        {activeRole === 'delivery' && (
          <div className="space-y-6">
            <div className="p-6 rounded-xl bg-white border border-[#E4E0D8] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#16423C]/10 text-[#16423C] flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#171614]">
                    Delivery Partner Dispatch
                  </h2>
                  <p className="text-xs text-[#5E5A52]">
                    Confirm doorstep fabric pickups and finished garment deliveries with OTP checks.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="active-delivery-select" className="sr-only">
                  Switch delivery partner
                </label>
                <select
                  id="active-delivery-select"
                  value={selectedDeliveryId}
                  onChange={(e) => setSelectedDeliveryId(e.target.value)}
                  className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                >
                  {approvedDelivery.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} · {d.roleType}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowDeliveryReg((prev) => !prev)}
                  className="px-3.5 py-2 text-xs font-medium text-[#16423C] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md whitespace-nowrap cursor-pointer"
                >
                  {showDeliveryReg ? 'Close Form' : 'Join as Delivery Partner'}
                </button>
              </div>
            </div>

            {deliveryRegNotice && (
              <div
                role="status"
                className="px-4 py-3 rounded-lg bg-[#EDF5F2] border border-[#CFE2DC] text-xs font-medium text-[#16423C]"
              >
                {deliveryRegNotice}
              </div>
            )}

            {showDeliveryReg && (
              <form
                onSubmit={handleDeliverySubmit}
                className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-4"
              >
                <h3 className="text-base font-semibold text-[#171614]">
                  Delivery Partner Registration
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <input
                    type="text"
                    required
                    value={partnerName}
                    onChange={(e) => setPartnerName(e.target.value)}
                    placeholder="Full Name"
                    className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  />
                  <input
                    type="text"
                    required
                    value={partnerZone}
                    onChange={(e) => setPartnerZone(e.target.value)}
                    placeholder="Service Area (e.g., Rahul Vihar-I)"
                    className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  />
                  <input
                    type="text"
                    value={partnerVehicle}
                    onChange={(e) => setPartnerVehicle(e.target.value)}
                    placeholder="Vehicle & Plate No."
                    className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  />
                  <select
                    value={partnerRoleType}
                    onChange={(e) =>
                      setPartnerRoleType(e.target.value as DeliveryPartnerProfile['roleType'])
                    }
                    className="px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="Pickup Specialist">Pickup Specialist</option>
                    <option value="Delivery Specialist">Delivery Specialist</option>
                    <option value="Both Pickup & Delivery">Both Pickup &amp; Delivery</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md cursor-pointer"
                >
                  Submit Partner Application
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                <p className="text-xs text-[#5E5A52]">Pending Pickups</p>
                <p className="font-mono text-2xl font-semibold text-[#171614] tabular-nums mt-1">
                  {pickupTasks.length}
                </p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                <p className="text-xs text-[#5E5A52]">Pending Deliveries</p>
                <p className="font-mono text-2xl font-semibold text-[#171614] tabular-nums mt-1">
                  {deliveryTasks.length}
                </p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                <p className="text-xs text-[#5E5A52]">Trip Earnings Logged</p>
                <p className="font-mono text-2xl font-semibold text-[#16423C] tabular-nums mt-1">
                  {formatINR(partnerEarnings)}
                </p>
              </div>
            </div>

            {/* Recharts Fleet Analytics & Partner Workload */}
            <DeliveryAnalyticsPanel
              orders={orders}
              partners={deliveryPartners}
              selectedPartner={currentPartner}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pickup Queue */}
              <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-4">
                <h3 className="text-base font-semibold text-[#171614] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                  Doorstep Pickup Queue
                </h3>
                {pickupTasks.length === 0 ? (
                  <p className="text-sm text-[#5E5A52]">No pending fabric pickups assigned.</p>
                ) : (
                  pickupTasks.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] space-y-2.5"
                    >
                      <div className="flex justify-between items-baseline gap-2">
                        <span className="font-mono text-sm font-semibold text-[#171614]">
                          #{order.id} · {order.customerName}
                        </span>
                        <span className="text-xs font-mono text-[#5E5A52] shrink-0">
                          OTP {order.pickupOtp}
                        </span>
                      </div>
                      <p className="text-xs text-[#5E5A52]">
                        {order.pickupAddress}, {order.city} – {order.pincode} · Slot:{' '}
                        {order.pickupSlot}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onAdvanceStage(
                              order.id,
                              'cloth_picked_up',
                              `Cloth & sample collected from ${order.customerName} by ${currentPartner?.name} (OTP verified).`
                            )
                          }
                          className="px-3.5 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md whitespace-nowrap cursor-pointer"
                        >
                          Confirm Cloth Picked Up
                        </button>
                        <a
                          href={buildGoogleMapsRouteUrl({
                            address: order.pickupAddress,
                            city: order.city,
                            pincode: order.pincode,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`delivery-maps-route-${order.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#16423C] bg-white border border-[#DCD6CB] hover:border-[#16423C] rounded-md transition-colors whitespace-nowrap"
                        >
                          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                          Navigate on Maps
                        </a>
                        {order.customerPhone && (
                          <a
                            href={`tel:${order.customerPhone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-[#5E5A52] hover:text-[#16423C] whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            Call
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </section>

              {/* Delivery Queue */}
              <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-4">
                <h3 className="text-base font-semibold text-[#171614] flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                  Final Delivery Queue
                </h3>
                {deliveryTasks.length === 0 ? (
                  <p className="text-sm text-[#5E5A52]">No pending finished deliveries assigned.</p>
                ) : (
                  deliveryTasks.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] space-y-2.5"
                    >
                      <div className="flex justify-between items-baseline gap-2">
                        <span className="font-mono text-sm font-semibold text-[#171614]">
                          #{order.id} · {order.customerName}
                        </span>
                        <span className="text-xs font-mono text-[#5E5A52] shrink-0">
                          OTP {order.deliveryOtp}
                        </span>
                      </div>
                      <p className="text-xs text-[#5E5A52]">
                        {order.pickupAddress}, {order.city} – {order.pincode} ·{' '}
                        {order.paymentStatus === 'Pending COD'
                          ? `Collect COD ${formatINR(order.pricing.totalAmount)}`
                          : 'Prepaid Online'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {order.currentStage === 'ready_for_delivery' ? (
                          <button
                            type="button"
                            onClick={() =>
                              onAdvanceStage(
                                order.id,
                                'out_for_delivery',
                                `${currentPartner?.name} picked up finished garment bag and is out for delivery.`
                              )
                            }
                            className="px-3.5 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md whitespace-nowrap cursor-pointer"
                          >
                            Start Out for Delivery
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onAdvanceStage(
                                order.id,
                                'delivered',
                                `Delivered to ${order.customerName} by ${currentPartner?.name} with OTP confirmation.`
                              )
                            }
                            className="px-3.5 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md whitespace-nowrap cursor-pointer"
                          >
                            Confirm Final Delivery
                          </button>
                        )}
                        <a
                          href={buildGoogleMapsRouteUrl({
                            address: order.pickupAddress,
                            city: order.city,
                            pincode: order.pincode,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`delivery-maps-route-${order.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#16423C] bg-white border border-[#DCD6CB] hover:border-[#16423C] rounded-md transition-colors whitespace-nowrap"
                        >
                          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                          Navigate on Maps
                        </a>
                        {order.customerPhone && (
                          <a
                            href={`tel:${order.customerPhone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-[#5E5A52] hover:text-[#16423C] whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            Call
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </section>
            </div>
          </div>
        )}

        {/* 4. MASTER ADMIN CONSOLE */}
        {activeRole === 'admin' && !adminUnlocked && (
          <section
            data-testid="admin-pin-gate"
            aria-label="Master Admin Owner Verification"
            className="max-w-lg mx-auto my-6 p-7 sm:p-8 rounded-2xl bg-white border border-[#E4E0D8] shadow-[0_20px_44px_-28px_rgba(22,66,60,0.28)]"
          >
            <div className="w-11 h-11 rounded-full bg-[#16423C]/10 text-[#16423C] flex items-center justify-center mb-5">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#9A6B2F] mb-1.5">
              Owner Protected Workspace
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171614] mb-2">
              Master Admin Console Locked
            </h2>
            <p className="text-sm text-[#5E5A52] leading-relaxed mb-6">
              Enter your studio owner PIN to access commission controls, partner approvals, rate
              cards, refunds, and revenue analytics.
            </p>

            <form onSubmit={handleAdminUnlock} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-pin-input"
                  className="block text-xs font-medium text-[#171614] mb-1.5"
                >
                  Studio Owner PIN (4–6 digits)
                </label>
                <input
                  id="admin-pin-input"
                  data-testid="admin-pin-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={pinAttempt}
                  onChange={(e) => {
                    setPinAttempt(e.target.value.replace(/\D/g, ''));
                    if (pinError) setPinError('');
                  }}
                  placeholder="Enter 4-digit PIN"
                  className="w-full px-4 py-3 text-base font-mono tracking-[0.28em] bg-[#FAF9F7] border border-[#DCD6CB] focus:border-[#16423C] rounded-md text-[#171614]"
                />
                {pinError && (
                  <p
                    role="alert"
                    data-testid="admin-pin-error"
                    className="mt-2 text-xs text-[#B42318]"
                  >
                    {pinError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                data-testid="admin-pin-unlock-btn"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
              >
                <Unlock className="w-4 h-4" aria-hidden="true" />
                Unlock Admin Console
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-dashed border-[#E4E0D8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5E5A52]">
              <span>
                Default Studio PIN:{' '}
                <strong className="font-mono text-[#171614]">{MASTER_ADMIN_DEFAULT_PIN}</strong>
              </span>
              <span>Customizable once unlocked</span>
            </div>
          </section>
        )}

        {activeRole === 'admin' && adminUnlocked && (
          <div data-testid="admin-unlocked-workspace" className="space-y-8">
            <div className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#16423C]/10 text-[#16423C] flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-[#171614]">
                      Tailergram Master Admin Console
                    </h2>
                    <p className="text-xs text-[#5E5A52]">
                      Approve tailors &amp; delivery partners, dispatch orders, set prices, and monitor commission revenue.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <label htmlFor="admin-commission-input" className="text-[#5E5A52] whitespace-nowrap">
                      Platform Commission (%)
                    </label>
                    <input
                      id="admin-commission-input"
                      type="number"
                      min={10}
                      max={50}
                      value={commissionDraft ?? String(commissionPercent)}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setCommissionDraft(raw);
                        const num = Number(raw);
                        if (raw !== '' && Number.isFinite(num) && num >= 10 && num <= 50) {
                          onUpdateCommissionPercent(Math.round(num));
                        }
                      }}
                      onBlur={() => {
                        const num = Number(commissionDraft);
                        if (commissionDraft !== null) {
                          const clamped = Number.isFinite(num)
                            ? Math.max(10, Math.min(50, Math.round(num)))
                            : commissionPercent;
                          onUpdateCommissionPercent(clamped);
                          setCommissionDraft(null);
                        }
                      }}
                      className="w-16 px-2.5 py-1.5 font-mono text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md tabular-nums"
                    />
                  </div>
                  <button
                    type="button"
                    data-testid="admin-change-pin-toggle"
                    onClick={() => {
                      setShowChangePin((prev) => !prev);
                      setPinUpdateMessage('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#16423C] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    Change PIN
                  </button>
                  <button
                    type="button"
                    data-testid="admin-lock-btn"
                    onClick={handleAdminLock}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-[#171614] bg-white border border-[#DCD6CB] hover:border-[#B42318] hover:text-[#B42318] rounded-md whitespace-nowrap cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Lock Console
                  </button>
                </div>
              </div>

              {showChangePin && (
                <form
                  onSubmit={handleSaveNewPin}
                  className="pt-4 border-t border-dashed border-[#E4E0D8] flex flex-wrap items-end gap-3"
                >
                  <div>
                    <label
                      htmlFor="admin-new-pin-input"
                      className="block text-xs font-medium text-[#171614] mb-1"
                    >
                      New Studio PIN (4–6 numeric digits)
                    </label>
                    <input
                      id="admin-new-pin-input"
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={newPinDraft}
                      onChange={(e) => setNewPinDraft(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g., 4589"
                      className="w-44 px-3 py-1.5 text-sm font-mono bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md cursor-pointer"
                  >
                    Save New PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowChangePin(false)}
                    className="px-3 py-1.5 text-xs text-[#5E5A52] hover:text-[#171614] cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {pinUpdateMessage && (
                <p className="text-xs font-medium text-[#16423C]">{pinUpdateMessage}</p>
              )}
            </div>

            {/* Admin KPI Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                <p className="text-xs text-[#5E5A52]">Active / Total Orders</p>
                <p className="font-mono text-2xl font-semibold text-[#171614] tabular-nums mt-1">
                  {financials.activeOrderCount} / {orders.length}
                </p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                <p className="text-xs text-[#5E5A52]">Gross Order Volume</p>
                <p className="font-mono text-2xl font-semibold text-[#171614] tabular-nums mt-1">
                  {formatINR(financials.totalGrossVolume)}
                </p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                <p className="text-xs text-[#5E5A52]">Tailor Payouts</p>
                <p className="font-mono text-2xl font-semibold text-[#171614] tabular-nums mt-1">
                  {formatINR(financials.totalTailorPayouts)}
                </p>
              </div>
              <div className="p-5 rounded-xl bg-white border border-[#E4E0D8]">
                <p className="text-xs text-[#5E5A52]">Platform Commission</p>
                <p className="font-mono text-2xl font-semibold text-[#16423C] tabular-nums mt-1">
                  {formatINR(financials.totalPlatformCommission)}
                </p>
              </div>
            </div>

            {/* Recharts Revenue Split & Fulfillment Pipeline Analytics */}
            <AdminAnalyticsPanel orders={orders} />

            {/* Order Assignment & Control Table */}
            <section className="p-6 rounded-xl bg-white border border-[#E4E0D8]">
              <h3 className="text-base font-semibold text-[#171614] mb-4">
                Order Dispatch &amp; Partner Assignment
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E0D8] text-[#5E5A52]">
                      <th className="py-2.5 pr-4 font-medium">Order</th>
                      <th className="py-2.5 pr-4 font-medium">Stage</th>
                      <th className="py-2.5 pr-4 font-medium">Pickup Partner</th>
                      <th className="py-2.5 pr-4 font-medium">Master Tailor</th>
                      <th className="py-2.5 pr-4 font-medium">Delivery Partner</th>
                      <th className="py-2.5 pr-4 font-medium text-right">Commission</th>
                      <th className="py-2.5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E0D8]">
                    {orders.map((order) => {
                      const stage = getStageMeta(order.currentStage);
                      return (
                        <tr key={order.id} className="hover:bg-[#FAF9F7]">
                          <td className="py-3 pr-4">
                            <button
                              type="button"
                              onClick={() => onTrackOrder(order.id)}
                              className="font-mono font-semibold text-[#16423C] hover:underline cursor-pointer"
                            >
                              #{order.id}
                            </button>
                            <div className="text-[#5E5A52]">{order.customerName}</div>
                          </td>
                          <td className="py-3 pr-4 whitespace-nowrap text-[#171614]">
                            {stage.stepNumber}. {stage.label}
                          </td>
                          <td className="py-3 pr-4">
                            <select
                              aria-label={`Assign pickup partner for ${order.id}`}
                              value={order.pickupPartnerId || ''}
                              onChange={(e) =>
                                onAssignPartners(order.id, { pickupPartnerId: e.target.value })
                              }
                              className="px-2 py-1.5 bg-[#FAF9F7] border border-[#E4E0D8] rounded text-xs"
                            >
                              <option value="">Unassigned</option>
                              {approvedDelivery.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pr-4">
                            <select
                              aria-label={`Assign tailor for ${order.id}`}
                              value={order.tailorId || ''}
                              onChange={(e) =>
                                onAssignPartners(order.id, { tailorId: e.target.value })
                              }
                              className="px-2 py-1.5 bg-[#FAF9F7] border border-[#E4E0D8] rounded text-xs"
                            >
                              <option value="">Unassigned</option>
                              {approvedTailors.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pr-4">
                            <select
                              aria-label={`Assign delivery partner for ${order.id}`}
                              value={order.deliveryPartnerId || ''}
                              onChange={(e) =>
                                onAssignPartners(order.id, { deliveryPartnerId: e.target.value })
                              }
                              className="px-2 py-1.5 bg-[#FAF9F7] border border-[#E4E0D8] rounded text-xs"
                            >
                              <option value="">Unassigned</option>
                              {approvedDelivery.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#171614]">
                            {formatINR(order.pricing.platformCommission)}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            {order.paymentStatus === 'Refunded' ? (
                              <span className="text-[#5E5A52]">Refunded</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onRefundOrder(order.id)}
                                className="text-[#B42318] hover:underline cursor-pointer"
                              >
                                Issue Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Tailor & Delivery Partner Approvals */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-3">
                <h3 className="text-base font-semibold text-[#171614]">
                  Tailor Onboarding &amp; Approvals ({tailors.length})
                </h3>
                {tailors.map((tailor) => (
                  <div
                    key={tailor.id}
                    className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#171614]">{tailor.name}</p>
                      <p className="text-xs text-[#5E5A52]">
                        {tailor.city} · {tailor.workMode} · {tailor.experienceYears} yrs ·{' '}
                        <span className="font-medium text-[#171614]">{tailor.status}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {tailor.status !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => onUpdateTailorStatus(tailor.id, 'Approved')}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-[#16423C] rounded cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {tailor.status !== 'Rejected' && (
                        <button
                          type="button"
                          onClick={() => onUpdateTailorStatus(tailor.id, 'Rejected')}
                          className="px-2.5 py-1 text-xs font-medium text-[#B42318] border border-[#E4E0D8] bg-white rounded cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </section>

              <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-3">
                <h3 className="text-base font-semibold text-[#171614]">
                  Delivery Partner Approvals ({deliveryPartners.length})
                </h3>
                {deliveryPartners.map((partner) => (
                  <div
                    key={partner.id}
                    className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#171614]">{partner.name}</p>
                      <p className="text-xs text-[#5E5A52]">
                        {partner.zone} · {partner.roleType} ·{' '}
                        <span className="font-medium text-[#171614]">{partner.status}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {partner.status !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => onUpdateDeliveryStatus(partner.id, 'Approved')}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-[#16423C] rounded cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {partner.status !== 'Rejected' && (
                        <button
                          type="button"
                          onClick={() => onUpdateDeliveryStatus(partner.id, 'Rejected')}
                          className="px-2.5 py-1 text-xs font-medium text-[#B42318] border border-[#E4E0D8] bg-white rounded cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </section>
            </div>

            {/* Category Pricing & Support Tickets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-3">
                <h3 className="text-base font-semibold text-[#171614]">
                  Stitching Rate Card Management
                </h3>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 py-2 border-b border-[#E4E0D8] last:border-b-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#171614]">{cat.name}</p>
                      <p className="text-xs text-[#5E5A52]">{cat.audience}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        aria-label={`Stitching price for ${cat.name}`}
                        value={priceDrafts[cat.id] ?? String(cat.stitchingPrice)}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({ ...prev, [cat.id]: e.target.value }))
                        }
                        className="w-24 px-2.5 py-1 text-sm font-mono bg-[#FAF9F7] border border-[#E4E0D8] rounded tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const parsed = Number(priceDrafts[cat.id] ?? cat.stitchingPrice);
                          if (Number.isFinite(parsed) && parsed >= 100) {
                            onUpdateCategoryPrice(cat.id, parsed);
                          }
                        }}
                        className="px-3 py-1 text-xs font-medium text-[#16423C] border border-[#E4E0D8] hover:border-[#16423C] rounded cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </section>

              <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-3">
                <h3 className="text-base font-semibold text-[#171614]">
                  Customer Support &amp; Alteration Tickets ({tickets.length})
                </h3>
                {tickets.length === 0 ? (
                  <p className="text-sm text-[#5E5A52]">All customer tickets are resolved.</p>
                ) : (
                  tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#171614]">
                          {ticket.id} · #{ticket.orderId} · {ticket.type}
                        </span>
                        <span
                          className={
                            ticket.status === 'Resolved'
                              ? 'text-[#16423C] font-medium'
                              : 'text-[#9A6B2F] font-medium'
                          }
                        >
                          {ticket.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#171614]">{ticket.message}</p>
                      <div className="flex items-center justify-between text-[11px] text-[#5E5A52]">
                        <span>
                          {ticket.customerName} · {ticket.createdAt}
                        </span>
                        {ticket.status === 'Open' && (
                          <button
                            type="button"
                            onClick={() => onResolveTicket(ticket.id)}
                            className="inline-flex items-center gap-1 text-[#16423C] font-medium hover:underline cursor-pointer"
                          >
                            <Check className="w-3 h-3" aria-hidden="true" />
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
