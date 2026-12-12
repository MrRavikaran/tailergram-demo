import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Search,
  Star,
} from 'lucide-react';
import type {
  DeliveryPartnerProfile,
  OrderReview,
  SupportTicket,
  TailoringOrder,
  TailorProfile,
} from '../types/tailergram';
import {
  buildWhatsappOrderUrl,
  formatINR,
  formatOrderDateLabel,
  getStageMeta,
} from '../utils/tailergramLogic';
import { OrderProgressStepper } from './OrderProgressStepper';

interface TrackOrderViewProps {
  orders: TailoringOrder[];
  selectedOrderId: string;
  onSelectOrder: (id: string) => void;
  tailors: TailorProfile[];
  deliveryPartners: DeliveryPartnerProfile[];
  tickets: SupportTicket[];
  focusSection?: 'alteration' | null;
  onClearFocusSection?: () => void;
  onSubmitReview: (orderId: string, review: OrderReview) => void;
  onCreateTicket: (ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>) => void;
  onToggleWhatsapp: (orderId: string) => void;
  isSignedIn?: boolean;
  onOpenLogin?: () => void;
}

export function TrackOrderView({
  orders,
  selectedOrderId,
  onSelectOrder,
  tailors,
  deliveryPartners,
  tickets,
  focusSection,
  onClearFocusSection,
  onSubmitReview,
  onCreateTicket,
  onToggleWhatsapp,
  isSignedIn = false,
  onOpenLogin,
}: TrackOrderViewProps) {
  const [searchInput, setSearchInput] = useState<string>(selectedOrderId);
  const [searchNotFound, setSearchNotFound] = useState<string>('');
  const [showInvoice, setShowInvoice] = useState<boolean>(false);
  const [receiptFeedback, setReceiptFeedback] = useState<string>('');

  const [tailorRating, setTailorRating] = useState<number>(5);
  const [deliveryRating, setDeliveryRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewError, setReviewError] = useState<string>('');

  const [ticketType, setTicketType] =
    useState<SupportTicket['type']>('Alteration Request');
  const [ticketMessage, setTicketMessage] = useState<string>('');
  const [ticketError, setTicketError] = useState<string>('');
  const [ticketSubmitted, setTicketSubmitted] = useState<boolean>(false);

  const clearFocusRef = useRef(onClearFocusSection);
  clearFocusRef.current = onClearFocusSection;

  useEffect(() => {
    setSearchInput(selectedOrderId);
    setSearchNotFound('');
    setReceiptFeedback('');
    setReviewError('');
    setTicketError('');
  }, [selectedOrderId]);

  useEffect(() => {
    if (focusSection !== 'alteration') return;
    setTicketType('Alteration Request');
    setTicketSubmitted(false);
    setTicketError('');
    const timer = window.setTimeout(() => {
      const desk = document.getElementById('alteration-support-desk');
      desk?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const textarea = document.getElementById('ticket-message');
      if (textarea instanceof HTMLTextAreaElement) {
        textarea.focus();
      }
      clearFocusRef.current?.();
    }, 100);
    return () => window.clearTimeout(timer);
  }, [focusSection]);

  const activeOrder =
    orders.find((o) => o.id.toUpperCase() === selectedOrderId.toUpperCase()) ?? orders[0];

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const query = searchInput.trim().replace(/^#/, '').toUpperCase();
    const found = orders.find((o) => o.id.toUpperCase() === query);
    if (!found) {
      setSearchNotFound(
        `No order found matching #${query || '—'}. Try TG1001, TG1002, TG1003, or TG1004.`
      );
      return;
    }
    setSearchNotFound('');
    onSelectOrder(found.id);
    setShowInvoice(false);
    setTicketSubmitted(false);
  };

  if (!activeOrder) {
    return (
      <div className="max-w-[900px] mx-auto px-6 py-20 text-center">
        <h1 className="font-editorial text-3xl text-[#171614] mb-2">No Orders Available Yet</h1>
        <p className="text-sm text-[#5E5A52]">
          Book a doorstep tailoring pickup to view your live 9-stage progress stepper.
        </p>
      </div>
    );
  }

  const stageMeta = getStageMeta(activeOrder.currentStage);
  const assignedTailor = tailors.find((t) => t.id === activeOrder.tailorId);
  const pickupPartner = deliveryPartners.find((d) => d.id === activeOrder.pickupPartnerId);
  const deliveryPartner = deliveryPartners.find((d) => d.id === activeOrder.deliveryPartnerId);
  const orderTickets = tickets.filter((t) => t.orderId === activeOrder.id);

  const buildInvoicePlainText = () => {
    const lines = [
      `TAILERGRAM — TAX INVOICE (#${activeOrder.id})`,
      `Issued: ${activeOrder.createdAt}`,
      `Customer: ${activeOrder.customerName} (${activeOrder.customerPhone})`,
      `Address: ${activeOrder.pickupAddress}, ${activeOrder.city} - ${activeOrder.pincode}`,
      `----------------------------------------`,
      `${activeOrder.garmentName} x ${activeOrder.quantity}: ${formatINR(activeOrder.pricing.stitchingCharge)}`,
    ];
    if (activeOrder.pricing.fabricCharge > 0) {
      lines.push(`Tailergram Fabric Supply: ${formatINR(activeOrder.pricing.fabricCharge)}`);
    }
    lines.push(
      `Doorstep Pickup + Delivery: ${formatINR(
        activeOrder.pricing.pickupCharge + activeOrder.pricing.deliveryCharge
      )}`
    );
    if (activeOrder.pricing.expressCharge > 0) {
      lines.push(`Express Tailoring: ${formatINR(activeOrder.pricing.expressCharge)}`);
    }
    if (activeOrder.pricing.discountAmount > 0) {
      lines.push(
        `Coupon (${activeOrder.couponCode}): -${formatINR(activeOrder.pricing.discountAmount)}`
      );
    }
    lines.push(`----------------------------------------`);
    lines.push(
      `TOTAL (${activeOrder.paymentMethod} · ${activeOrder.paymentStatus}): ${formatINR(
        activeOrder.pricing.totalAmount
      )}`
    );
    lines.push(`Fit Guarantee: Free 7-day doorstep alterations included.`);
    return lines.join('\n');
  };

  const handleDownloadReceipt = () => {
    const content = buildInvoicePlainText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Tailergram-Invoice-${activeOrder.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setReceiptFeedback('Receipt downloaded.');
  };

  const handleCopyInvoice = async () => {
    const content = buildInvoicePlainText();
    try {
      await navigator.clipboard.writeText(content);
      setReceiptFeedback('Invoice summary copied.');
    } catch {
      setReceiptFeedback('Use Download Receipt to save a local copy.');
    }
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      setReviewError('Please write a short feedback note about the fit or delivery.');
      return;
    }
    setReviewError('');
    onSubmitReview(activeOrder.id, {
      tailorRating,
      deliveryRating,
      comment: reviewComment.trim(),
      submittedAt: formatOrderDateLabel(new Date()),
    });
    setReviewComment('');
  };

  const handleTicketSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!ticketMessage.trim()) {
      setTicketError('Please describe the alteration or question before submitting.');
      return;
    }
    setTicketError('');
    onCreateTicket({
      orderId: activeOrder.id,
      customerName: activeOrder.customerName,
      type: ticketType,
      message: ticketMessage.trim(),
    });
    setTicketMessage('');
    setTicketSubmitted(true);
  };

  return (
    <div className="bg-[#FAF9F7] min-h-screen py-8 sm:py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Header & Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6 no-print">
          <div>
            <p className="text-sm text-[#5E5A52] mb-1">Live 9-Stage Order Tracking</p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171614]">
              Order #{activeOrder.id}
            </h1>
            <p className="text-sm text-[#5E5A52] mt-1">
              {activeOrder.customerName} ({activeOrder.city}) · {activeOrder.garmentName} ×{' '}
              {activeOrder.quantity} · Current Status:{' '}
              <span className="font-semibold text-[#16423C]">{stageMeta.label}</span>
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
            <label htmlFor="track-order-input" className="sr-only">
              Enter order number
            </label>
            <div className="relative flex-1 sm:flex-initial">
              <Search
                className="w-4 h-4 text-[#5E5A52] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="track-order-input"
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Order ID (e.g. TG1001)"
                className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E0D8] rounded-md text-[#171614] w-full sm:w-48 font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Track Order
            </button>
          </form>
        </div>

        {searchNotFound && (
          <p role="alert" className="mb-5 text-sm text-[#B42318] no-print">
            {searchNotFound}
          </p>
        )}

        {!isSignedIn && onOpenLogin && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-white border border-[#E4E0D8] flex flex-wrap items-center justify-between gap-3 no-print">
            <p className="text-xs text-[#5E5A52]">
              Sign in with Google to save your tailoring orders and alteration tickets to your account across devices.
            </p>
            <button
              type="button"
              data-testid="track-signin-sync-btn"
              onClick={onOpenLogin}
              className="px-3.5 py-1.5 text-xs font-medium text-[#16423C] bg-[#FAF9F7] hover:bg-[#F3EFE8] border border-[#DCD6CB] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In to Sync Orders
            </button>
          </div>
        )}

        {/* Quick Order Switcher */}
        <div className="flex flex-wrap items-center gap-2 mb-7 pb-4 border-b border-[#E4E0D8] no-print">
          <span className="text-xs text-[#5E5A52] mr-1">Select Order:</span>
          {orders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => {
                onSelectOrder(order.id);
                setSearchInput(order.id);
                setSearchNotFound('');
                setShowInvoice(false);
                setTicketSubmitted(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                order.id === activeOrder.id
                  ? 'bg-[#16423C] text-white border-[#16423C]'
                  : 'bg-white text-[#171614] border-[#E4E0D8] hover:border-[#16423C]'
              }`}
            >
              #{order.id} · {order.customerName.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* Full-Width 9-Stage Visual Progress Stepper Card */}
        <section className="p-5 sm:p-7 rounded-xl bg-white border border-[#E4E0D8] mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-[#E4E0D8]">
            <div>
              <h2 className="text-base font-semibold text-[#171614]">
                Stitching &amp; Doorstep Logistics Tracker
              </h2>
              <p className="text-xs text-[#5E5A52] mt-0.5">
                Follow every milestone from doorstep pickup through quality check and delivery.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <a
                href={buildWhatsappOrderUrl(activeOrder, 'share')}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="track-whatsapp-order-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Send Order on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setShowInvoice((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#171614] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                {showInvoice ? 'Hide Invoice' : 'View Tax Invoice'}
              </button>
            </div>
          </div>

          <OrderProgressStepper
            key={activeOrder.id + activeOrder.currentStage}
            orderId={activeOrder.id}
            currentStage={activeOrder.currentStage}
            stageHistory={activeOrder.stageHistory}
            expectedDeliveryDate={activeOrder.expectedDeliveryDate}
          />

          {/* Printable Tax Invoice */}
          {showInvoice && (
            <div className="mt-8 pt-6 border-t border-[#E4E0D8]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-editorial text-xl font-medium text-[#171614]">
                    Tax Invoice · #{activeOrder.id}
                  </h3>
                  <p className="text-xs text-[#5E5A52]">
                    Tailergram Bespoke Tailoring · Issued {activeOrder.createdAt}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    data-testid="download-receipt-btn"
                    onClick={handleDownloadReceipt}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Download Receipt
                  </button>
                  <button
                    type="button"
                    data-testid="copy-invoice-btn"
                    onClick={() => void handleCopyInvoice()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171614] border border-[#E4E0D8] hover:border-[#16423C] rounded-md cursor-pointer transition-colors"
                  >
                    {receiptFeedback === 'Invoice summary copied.' ? (
                      <Check className="w-3.5 h-3.5 text-[#16423C]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    Copy Summary
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.print();
                      setReceiptFeedback('Print dialog requested.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171614] border border-[#E4E0D8] hover:border-[#16423C] rounded-md cursor-pointer transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Print
                  </button>
                </div>
              </div>
              {receiptFeedback && (
                <p
                  data-testid="receipt-action-feedback"
                  className="text-xs font-medium text-[#16423C] mb-3 no-print"
                >
                  {receiptFeedback}
                </p>
              )}

              <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] text-xs space-y-2">
                <div className="flex justify-between gap-4">
                  <span className="text-[#5E5A52]">Customer</span>
                  <span className="font-medium text-[#171614]">{activeOrder.customerName}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5E5A52]">Doorstep Address</span>
                  <span className="text-[#171614] text-right">
                    {activeOrder.pickupAddress}, {activeOrder.city} – {activeOrder.pincode}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5E5A52]">
                    {activeOrder.garmentName} × {activeOrder.quantity}
                  </span>
                  <span className="font-mono tabular-nums text-[#171614]">
                    {formatINR(activeOrder.pricing.stitchingCharge)}
                  </span>
                </div>
                {activeOrder.pricing.fabricCharge > 0 && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#5E5A52]">Tailergram Fabric Supply</span>
                    <span className="font-mono tabular-nums text-[#171614]">
                      {formatINR(activeOrder.pricing.fabricCharge)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <span className="text-[#5E5A52]">Doorstep Pickup + Delivery</span>
                  <span className="font-mono tabular-nums text-[#171614]">
                    {formatINR(
                      activeOrder.pricing.pickupCharge + activeOrder.pricing.deliveryCharge
                    )}
                  </span>
                </div>
                {activeOrder.pricing.expressCharge > 0 && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#5E5A52]">Express Tailoring</span>
                    <span className="font-mono tabular-nums text-[#171614]">
                      {formatINR(activeOrder.pricing.expressCharge)}
                    </span>
                  </div>
                )}
                {activeOrder.pricing.discountAmount > 0 && (
                  <div className="flex justify-between gap-4 text-[#16423C]">
                    <span>Coupon ({activeOrder.couponCode})</span>
                    <span className="font-mono tabular-nums">
                      −{formatINR(activeOrder.pricing.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-[#E4E0D8] flex justify-between font-semibold text-sm text-[#171614]">
                  <span>
                    Total ({activeOrder.paymentMethod} · {activeOrder.paymentStatus})
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatINR(activeOrder.pricing.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Secondary Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Assigned Team & OTP Verification */}
          <section className="p-6 rounded-xl bg-white border border-[#E4E0D8]">
            <h2 className="text-base font-semibold text-[#171614] mb-4">
              Tailor &amp; Delivery Partners
            </h2>
            <dl className="space-y-4 text-sm">
              <div className="pb-3 border-b border-[#E4E0D8]">
                <dt className="text-xs text-[#5E5A52]">Assigned Master Tailor</dt>
                <dd className="font-medium text-[#171614] mt-0.5">
                  {assignedTailor ? assignedTailor.name : 'Matching best specialist...'}
                </dd>
                {assignedTailor && (
                  <p className="text-xs text-[#5E5A52] mt-0.5">
                    {assignedTailor.workMode} · {assignedTailor.experienceYears} yrs exp ·{' '}
                    {assignedTailor.rating}★
                  </p>
                )}
              </div>

              <div className="pb-3 border-b border-[#E4E0D8]">
                <dt className="text-xs text-[#5E5A52]">Pickup Partner</dt>
                <dd className="font-medium text-[#171614] mt-0.5">
                  {pickupPartner ? pickupPartner.name : 'Scheduling pickup partner...'}
                </dd>
                {pickupPartner && (
                  <p className="text-xs text-[#5E5A52] mt-1 flex flex-wrap items-center gap-1.5">
                    <Phone className="w-3 h-3" aria-hidden="true" />
                    <span>{pickupPartner.phone}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Pickup OTP:{' '}
                      <strong className="font-mono text-[#171614]">{activeOrder.pickupOtp}</strong>
                    </span>
                  </p>
                )}
              </div>

              <div>
                <dt className="text-xs text-[#5E5A52]">Delivery Partner</dt>
                <dd className="font-medium text-[#171614] mt-0.5">
                  {deliveryPartner ? deliveryPartner.name : 'Assigned when garment is ready'}
                </dd>
                {deliveryPartner && (
                  <p className="text-xs text-[#5E5A52] mt-1 flex flex-wrap items-center gap-1.5">
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    <span>{deliveryPartner.zone}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Delivery OTP:{' '}
                      <strong className="font-mono text-[#171614]">
                        {activeOrder.deliveryOtp}
                      </strong>
                    </span>
                  </p>
                )}
              </div>
            </dl>

            <div className="mt-5 pt-4 border-t border-[#E4E0D8] flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs text-[#171614]">
                <MessageCircle className="w-4 h-4 text-[#16423C]" aria-hidden="true" />
                WhatsApp Stage Alerts
              </span>
              <button
                type="button"
                onClick={() => onToggleWhatsapp(activeOrder.id)}
                aria-pressed={activeOrder.whatsappUpdatesEnabled}
                className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                  activeOrder.whatsappUpdatesEnabled
                    ? 'bg-[#16423C] text-white border-[#16423C]'
                    : 'bg-[#FAF9F7] text-[#5E5A52] border-[#E4E0D8]'
                }`}
              >
                {activeOrder.whatsappUpdatesEnabled ? 'Enabled' : 'Paused'}
              </button>
            </div>
          </section>

          {/* Garment Specs & Customer Rating */}
          <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-6">
            <div>
              <h2 className="text-base font-semibold text-[#171614] mb-2">
                Garment &amp; Fit Specifications
              </h2>
              <p className="text-xs text-[#5E5A52] mb-2">
                {activeOrder.stitchMode === 'like_old_clothes'
                  ? 'Stitch Like Old Clothes (Sample Replica)'
                  : 'Stitch New Clothes'}{' '}
                ·{' '}
                {activeOrder.fabricSource === 'customer_fabric'
                  ? 'Customer Fabric'
                  : 'Tailergram Fabric'}
              </p>
              <p className="text-sm text-[#171614] mb-4">{activeOrder.designStyle}</p>
              <div className="grid grid-cols-3 gap-3 text-xs pt-3 border-t border-[#E4E0D8]">
                <div>
                  <span className="text-[#5E5A52] block">Chest</span>
                  <span className="font-mono font-medium text-[#171614] tabular-nums">
                    {activeOrder.measurements.chest || 'Sample'}
                  </span>
                </div>
                <div>
                  <span className="text-[#5E5A52] block">Waist</span>
                  <span className="font-mono font-medium text-[#171614] tabular-nums">
                    {activeOrder.measurements.waist || 'Sample'}
                  </span>
                </div>
                <div>
                  <span className="text-[#5E5A52] block">Shoulder</span>
                  <span className="font-mono font-medium text-[#171614] tabular-nums">
                    {activeOrder.measurements.shoulder || 'Sample'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E4E0D8] no-print">
              <h3 className="text-sm font-semibold text-[#171614] mb-2">
                Tailor &amp; Delivery Feedback
              </h3>
              {activeOrder.review ? (
                <div className="space-y-2 text-sm">
                  <p className="text-xs text-[#5E5A52]">
                    Tailor: {activeOrder.review.tailorRating}/5 ★ · Delivery:{' '}
                    {activeOrder.review.deliveryRating}/5 ★ · {activeOrder.review.submittedAt}
                  </p>
                  <p className="text-[#171614] leading-relaxed">
                    &ldquo;{activeOrder.review.comment}&rdquo;
                  </p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="block text-[#5E5A52] mb-1">Tailor Quality</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setTailorRating(star)}
                            aria-label={`Rate tailor ${star} stars`}
                            className="p-0.5 cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= tailorRating
                                  ? 'fill-[#9A6B2F] text-[#9A6B2F]'
                                  : 'text-[#D6D1C7]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="block text-[#5E5A52] mb-1">Delivery Care</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setDeliveryRating(star)}
                            aria-label={`Rate delivery ${star} stars`}
                            className="p-0.5 cursor-pointer"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= deliveryRating
                                  ? 'fill-[#9A6B2F] text-[#9A6B2F]'
                                  : 'text-[#D6D1C7]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <label htmlFor="review-comment" className="sr-only">
                    Write your feedback
                  </label>
                  <textarea
                    id="review-comment"
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => {
                      setReviewComment(e.target.value);
                      if (reviewError) setReviewError('');
                    }}
                    placeholder="Share how the fit and service felt..."
                    className={`w-full px-3 py-2 text-sm bg-[#FAF9F7] border rounded-md text-[#171614] ${
                      reviewError ? 'border-[#B42318]' : 'border-[#E4E0D8]'
                    }`}
                  />
                  {reviewError && (
                    <p role="alert" className="text-xs text-[#B42318]">
                      {reviewError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
                  >
                    Submit Feedback
                  </button>
                </form>
              )}
            </div>
          </section>

          {/* Alteration & Support Desk */}
          <section
            id="alteration-support-desk"
            data-testid="alteration-support-desk"
            className="p-6 rounded-xl bg-white border border-[#E4E0D8] no-print space-y-5"
          >
            <div>
              <h2 className="text-base font-semibold text-[#171614] mb-1">
                Alteration &amp; Support Desk
              </h2>
              <p className="text-xs text-[#5E5A52]">
                Every Tailergram garment includes complimentary 7-day doorstep alteration pickup.
              </p>
            </div>

            {ticketSubmitted ? (
              <div className="space-y-3">
                <p className="text-sm text-[#16423C] font-medium">
                  Support ticket logged for #{activeOrder.id}. Our studio coordinator will reach out
                  shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setTicketSubmitted(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-[#171614] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors cursor-pointer"
                >
                  Submit Another Request
                </button>
              </div>
            ) : (
              <form onSubmit={handleTicketSubmit} className="space-y-3">
                <label htmlFor="ticket-type" className="sr-only">
                  Request category
                </label>
                <select
                  id="ticket-type"
                  value={ticketType}
                  onChange={(e) => setTicketType(e.target.value as SupportTicket['type'])}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md text-[#171614]"
                >
                  <option value="Alteration Request">Free Fit Alteration Request</option>
                  <option value="Pickup Delay">Pickup / Delivery Timing Update</option>
                  <option value="Billing / Refund">Billing or Refund Assistance</option>
                  <option value="General Help">General Garment Query</option>
                </select>
                <label htmlFor="ticket-message" className="sr-only">
                  Describe your alteration or question
                </label>
                <textarea
                  id="ticket-message"
                  rows={3}
                  value={ticketMessage}
                  onChange={(e) => {
                    setTicketMessage(e.target.value);
                    if (ticketError) setTicketError('');
                  }}
                  placeholder="Describe what you need adjusted (e.g., taper waist by 0.5 inch)..."
                  className={`w-full px-3 py-2 text-sm bg-[#FAF9F7] border rounded-md text-[#171614] ${
                    ticketError ? 'border-[#B42318]' : 'border-[#E4E0D8]'
                  }`}
                />
                {ticketError && (
                  <p role="alert" className="text-xs text-[#B42318]">
                    {ticketError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full py-2 px-4 text-xs font-medium text-[#171614] bg-[#FAF9F7] border border-[#E4E0D8] hover:border-[#16423C] rounded-md transition-colors cursor-pointer"
                >
                  Submit Support Request
                </button>
              </form>
            )}

            <a
              href={buildWhatsappOrderUrl(activeOrder, 'support')}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="track-whatsapp-support-btn"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-[#16423C] bg-[#EDF5F2] border border-[#CFE2DC] hover:bg-[#16423C] hover:text-white rounded-md transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Chat on WhatsApp for Fitting Help
            </a>

            {orderTickets.length > 0 && (
              <div
                data-testid="order-logged-tickets"
                className="pt-4 border-t border-[#E4E0D8] space-y-2.5"
              >
                <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#9A6B2F]">
                  Active Requests for #{activeOrder.id} ({orderTickets.length})
                </p>
                {orderTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-3 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-[#16423C]">
                        {ticket.id} · {ticket.type}
                      </span>
                      <span className="font-medium text-[#9A6B2F]">{ticket.status}</span>
                    </div>
                    <p className="text-[#171614] leading-relaxed">{ticket.message}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
