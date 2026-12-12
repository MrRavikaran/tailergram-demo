import { type FormEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  CreditCard,
  Scissors,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import type {
  Coupon,
  PaymentMethod,
  SupportTicket,
  TailoringOrder,
} from '../types/tailergram';
import { formatINR } from '../utils/tailergramLogic';

export type HeroAssuranceModalMode = 'alterations' | 'payments';

interface HeroAssuranceModalProps {
  mode: HeroAssuranceModalMode | null;
  orders: TailoringOrder[];
  coupons: Coupon[];
  onClose: () => void;
  onCreateTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => void;
  onOpenAlterationDesk: (orderId: string) => void;
  onBookWithPayment: (paymentMethod: PaymentMethod, couponCode?: string) => void;
}

const PAYMENT_CARDS: {
  method: PaymentMethod;
  title: string;
  detail: string;
  tag: string;
  icon: 'upi' | 'cod' | 'card' | 'wallet';
}[] = [
  {
    method: 'UPI',
    title: 'Instant UPI (GPay, PhonePe, Paytm)',
    detail: 'Zero convenience fee with instant GST tax invoice generation.',
    tag: 'Most Popular',
    icon: 'upi',
  },
  {
    method: 'Cash on Delivery',
    title: 'Cash on Delivery (COD)',
    detail: 'Inspect your finished garment at your doorstep and pay via cash or UPI QR.',
    tag: 'Pay After Delivery',
    icon: 'cod',
  },
  {
    method: 'Debit/Credit Card',
    title: 'Debit / Credit Cards & Net Banking',
    detail: 'Visa, Mastercard, RuPay, and all major Indian banks supported.',
    tag: 'Encrypted Checkout',
    icon: 'card',
  },
  {
    method: 'Wallet',
    title: 'Digital Wallets',
    detail: 'Quick one-tap settlement for repeat tailoring orders.',
    tag: 'Fast Checkout',
    icon: 'wallet',
  },
];

function PaymentIcon({ type }: { type: 'upi' | 'cod' | 'card' | 'wallet' }) {
  switch (type) {
    case 'upi':
      return <Smartphone className="w-4 h-4 text-[#16423C]" aria-hidden="true" />;
    case 'cod':
      return <Banknote className="w-4 h-4 text-[#9A6B2F]" aria-hidden="true" />;
    case 'card':
      return <CreditCard className="w-4 h-4 text-[#16423C]" aria-hidden="true" />;
    case 'wallet':
      return <Wallet className="w-4 h-4 text-[#16423C]" aria-hidden="true" />;
  }
}

export function HeroAssuranceModal({
  mode,
  orders,
  coupons,
  onClose,
  onCreateTicket,
  onOpenAlterationDesk,
  onBookWithPayment,
}: HeroAssuranceModalProps) {
  const defaultOrderId =
    orders.find((o) => o.id === 'TG1001')?.id ?? orders[0]?.id ?? 'TG1001';

  const [selectedOrderId, setSelectedOrderId] = useState<string>(defaultOrderId);
  const [alterationNotes, setAlterationNotes] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [submittedOrderId, setSubmittedOrderId] = useState<string | null>(null);

  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('UPI');
  const [selectedCoupon, setSelectedCoupon] = useState<string>('');

  useEffect(() => {
    if (!mode) return;
    setSelectedOrderId(defaultOrderId);
    setAlterationNotes('');
    setFormError('');
    setSubmittedOrderId(null);
    setSelectedPayment('UPI');
    setSelectedCoupon('');
    // Reset only when modal opens or switches mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (!mode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  if (!mode) return null;

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) ?? orders[0];

  const handleAlterationSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = alterationNotes.trim();
    if (!trimmed) {
      setFormError('Please describe the adjustment you need (for example: taper waist by 0.5 inch).');
      return;
    }
    if (!selectedOrder) {
      setFormError('Please select an order to schedule a free alteration pickup.');
      return;
    }

    onCreateTicket({
      orderId: selectedOrder.id,
      customerName: selectedOrder.customerName,
      type: 'Alteration Request',
      message: trimmed,
    });
    setFormError('');
    setAlterationNotes('');
    setSubmittedOrderId(selectedOrder.id);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171614]/55 backdrop-blur-[2px] p-4"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hero-assurance-modal-title"
        data-testid={`hero-assurance-modal-${mode}`}
        className="w-full max-w-[620px] max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#DCD6CB] shadow-[0_28px_60px_-24px_rgba(23,22,20,0.45)]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-dashed border-[#E4E0D8]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] font-semibold text-[#9A6B2F] mb-1">
              {mode === 'alterations' ? 'Tailergram Fit Guarantee' : 'Flexible Checkout Options'}
            </p>
            <h2
              id="hero-assurance-modal-title"
              className="font-editorial text-2xl font-medium text-[#171614]"
            >
              {mode === 'alterations'
                ? 'Free 7-Day Doorstep Alterations'
                : 'UPI & Cash on Delivery'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-md text-[#5E5A52] hover:text-[#171614] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        {mode === 'alterations' ? (
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
                <Scissors className="w-4 h-4 text-[#16423C] mb-1.5" aria-hidden="true" />
                <p className="text-xs font-semibold text-[#171614]">Same Master Tailor</p>
                <p className="text-[11px] text-[#5E5A52] mt-0.5 leading-relaxed">
                  Adjusted by the atelier that cut your original pattern.
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
                <ShieldCheck className="w-4 h-4 text-[#16423C] mb-1.5" aria-hidden="true" />
                <p className="text-xs font-semibold text-[#171614]">Zero Pickup Fee</p>
                <p className="text-[11px] text-[#5E5A52] mt-0.5 leading-relaxed">
                  Complimentary OTP-verified doorstep pickup &amp; return for 7 days.
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
                <CheckCircle2 className="w-4 h-4 text-[#9A6B2F] mb-1.5" aria-hidden="true" />
                <p className="text-xs font-semibold text-[#171614]">48-Hr Turnaround</p>
                <p className="text-[11px] text-[#5E5A52] mt-0.5 leading-relaxed">
                  Sleeve, waist, hem, or collar refinements delivered pressed.
                </p>
              </div>
            </div>

            {submittedOrderId ? (
              <div
                data-testid="alteration-modal-confirmation"
                className="p-5 rounded-xl bg-[#FAF9F7] border border-[#16423C]/35 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-5 h-5 text-[#16423C] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#171614]">
                      Free Alteration Pickup Logged for #{submittedOrderId}
                    </p>
                    <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">
                      Your request has been sent to the Tailergram studio coordinator and added to
                      the live support queue on your order tracker.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = submittedOrderId;
                      onClose();
                      onOpenAlterationDesk(targetId);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
                  >
                    View Order #{submittedOrderId} Tracker
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedOrderId(null)}
                    className="px-3.5 py-2 text-xs font-medium text-[#171614] bg-white border border-[#DCD6CB] hover:border-[#16423C] rounded-md transition-colors cursor-pointer"
                  >
                    Request Another Adjustment
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAlterationSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="modal-alteration-order"
                    className="block text-xs font-semibold text-[#171614] mb-1.5"
                  >
                    Select Your Order
                  </label>
                  <select
                    id="modal-alteration-order"
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                  >
                    {orders.map((order) => (
                      <option key={order.id} value={order.id}>
                        #{order.id} · {order.garmentName} ({order.customerName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-alteration-notes"
                    className="block text-xs font-semibold text-[#171614] mb-1.5"
                  >
                    What fit adjustment would you like?
                  </label>
                  <textarea
                    id="modal-alteration-notes"
                    rows={3}
                    value={alterationNotes}
                    onChange={(e) => {
                      setAlterationNotes(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="e.g., Taper shirt waist by 0.5 inch and shorten sleeves slightly..."
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                  />
                  {formError && (
                    <p role="alert" className="text-xs text-[#B42318] mt-1">
                      {formError}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4E0D8]">
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = selectedOrder?.id ?? defaultOrderId;
                      onClose();
                      onOpenAlterationDesk(targetId);
                    }}
                    className="text-xs font-medium text-[#16423C] underline underline-offset-4 hover:text-[#10322D] cursor-pointer"
                  >
                    Open Full Alteration Desk →
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
                  >
                    Schedule Free Alteration
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="p-6 space-y-5">
            <p className="text-sm text-[#5E5A52] leading-relaxed">
              Select your preferred payment method below and optionally pick an active promo code to
              pre-apply it at checkout.
            </p>

            <div
              role="radiogroup"
              aria-label="Choose preferred payment method"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {PAYMENT_CARDS.map((card) => {
                const isSelected = selectedPayment === card.method;
                return (
                  <button
                    key={card.method}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    data-testid={`payment-card-${card.icon}`}
                    onClick={() => setSelectedPayment(card.method)}
                    className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#16423C]/5 border-[#16423C] ring-1 ring-[#16423C]'
                        : 'bg-[#FAF9F7] border-[#E4E0D8] hover:border-[#16423C]/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <PaymentIcon type={card.icon} />
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] font-semibold text-[#9A6B2F]">
                          {isSelected && (
                            <Check className="w-3 h-3 text-[#16423C]" aria-hidden="true" />
                          )}
                          {isSelected ? 'Selected' : card.tag}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#171614]">{card.title}</p>
                      <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">{card.detail}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {coupons.length > 0 && (
              <div className="p-4 rounded-xl bg-[#FAF9F7] border border-dashed border-[#D8D1C5] space-y-2.5">
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#16423C]">
                  Tap a Promo Code to Pre-Apply at Checkout
                </p>
                <div className="flex flex-col gap-2">
                  {coupons.map((coupon) => {
                    const active = selectedCoupon === coupon.code;
                    return (
                      <button
                        key={coupon.code}
                        type="button"
                        aria-pressed={active}
                        data-testid={`modal-coupon-${coupon.code}`}
                        onClick={() =>
                          setSelectedCoupon((prev) => (prev === coupon.code ? '' : coupon.code))
                        }
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          active
                            ? 'bg-white border-[#16423C] text-[#171614]'
                            : 'bg-white/70 border-[#E4E0D8] text-[#5E5A52] hover:border-[#16423C]/60'
                        }`}
                      >
                        <span>
                          <strong className="font-mono text-[#16423C]">{coupon.code}</strong>:{' '}
                          {coupon.description} (min {formatINR(coupon.minOrder)})
                        </span>
                        <span className="font-medium text-[#16423C] shrink-0">
                          {active ? 'Applied ✓' : 'Use'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4E0D8]">
              <button
                type="button"
                data-testid="modal-book-cod-btn"
                onClick={() => {
                  onClose();
                  onBookWithPayment('Cash on Delivery', selectedCoupon || undefined);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#171614] bg-white border border-[#DCD6CB] hover:border-[#16423C] hover:text-[#16423C] rounded-md transition-colors cursor-pointer"
              >
                Book with Cash on Delivery
              </button>
              <button
                type="button"
                data-testid="modal-book-selected-btn"
                onClick={() => {
                  onClose();
                  onBookWithPayment(selectedPayment, selectedCoupon || undefined);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
              >
                Continue with {selectedPayment}
                {selectedCoupon ? ` (${selectedCoupon})` : ''}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
