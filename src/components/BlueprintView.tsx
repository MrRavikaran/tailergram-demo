import { useMemo, useState } from 'react';
import { Check, Printer, Sparkles } from 'lucide-react';
import type { BusinessRequirementsPlan, PaymentMethod } from '../types/tailergram';
import { calculateBlueprintProjection, formatINR } from '../utils/tailergramLogic';

interface BlueprintViewProps {
  plan: BusinessRequirementsPlan;
  onUpdatePlan: (nextPlan: BusinessRequirementsPlan) => void;
}

const ALL_PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash on Delivery',
  'Debit/Credit Card',
  'Net Banking',
  'Wallet',
];

const RECOMMENDED_STACK = [
  {
    layer: 'Frontend Web App',
    tech: 'React + TypeScript + Tailwind CSS',
    purpose: 'Fast mobile-first customer booking, 9-stage live stepper, and 4 role dashboards.',
  },
  {
    layer: 'Backend & API',
    tech: 'Node.js + Express',
    purpose: 'Order assignment, commission ledger, OTP verification, and WhatsApp webhooks.',
  },
  {
    layer: 'Database & Storage',
    tech: 'PostgreSQL / Cloud Storage',
    purpose: 'Structured order history, measurement charts, and private encrypted cloth photos.',
  },
  {
    layer: 'Maps, Payments & Auth',
    tech: 'Google Maps API · Razorpay/UPI · OTP Login',
    purpose: 'Doorstep pickup routing, instant UPI or COD settlement, and secure partner login.',
  },
];

export function BlueprintView({ plan, onUpdatePlan }: BlueprintViewProps) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [strategyLoading, setStrategyLoading] = useState(false);
  const [strategyError, setStrategyError] = useState('');
  const [strategyAdvice, setStrategyAdvice] = useState('');

  const projection = useMemo(() => calculateBlueprintProjection(plan), [plan]);

  const updateField = <K extends keyof BusinessRequirementsPlan>(
    key: K,
    value: BusinessRequirementsPlan[K]
  ) => {
    setSavedNotice(false);
    onUpdatePlan({ ...plan, [key]: value });
  };

  const togglePaymentMethod = (method: PaymentMethod) => {
    const exists = plan.paymentMethods.includes(method);
    const next = exists
      ? plan.paymentMethods.filter((m) => m !== method)
      : [...plan.paymentMethods, method];
    if (next.length === 0) return;
    updateField('paymentMethods', next);
  };

  const handleGenerateStrategy = async () => {
    setStrategyLoading(true);
    setStrategyError('');
    setStrategyAdvice('');
    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'business',
          prompt: `Create a practical 90-day city launch roadmap for ${plan.websiteName} launching as "${plan.launchScope}" in ${plan.launchCity}. Fabric model: ${plan.fabricModel}. Tailor model: ${plan.tailorModel}. Delivery: ${plan.deliveryModel}. Payments: ${plan.paymentMethods.join(', ')}. Commission: ${plan.commissionPercent}% on average ₹${plan.averageStitchingFee} order targeting ${plan.monthlyOrderTarget} orders/month. Platform scope: ${plan.platformScope}. Special goal: ${plan.customFeaturesNote}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStrategyError(data.error || 'Could not generate a launch roadmap right now.');
      } else {
        setStrategyAdvice(data.answer);
      }
    } catch {
      setStrategyError('Network error while connecting to the strategy desk.');
    } finally {
      setStrategyLoading(false);
    }
  };

  return (
    <div className="bg-[#FAF9F7] min-h-screen py-8 sm:py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 no-print">
          <div>
            <p className="text-sm text-[#5E5A52] mb-1">Founder Planning &amp; Requirements</p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171614]">
              Tailergram Launch Blueprint
            </h1>
            <p className="text-sm text-[#5E5A52] mt-1 max-w-[60ch]">
              Finalize your business decisions across geography, fabric supply, tailor staffing,
              delivery operations, and commission economics—with live financial projections.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#171614] bg-white border border-[#E4E0D8] hover:border-[#16423C] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print Business Brief
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Columns: 10-Point Business Requirements Form */}
          <div className="lg:col-span-7 space-y-6">
            <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8] space-y-5">
              <h2 className="font-editorial text-xl font-medium text-[#171614]">
                Business Requirements Checklist
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="bp-brand-name"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    1. Website / Brand Name
                  </label>
                  <input
                    id="bp-brand-name"
                    type="text"
                    value={plan.websiteName}
                    onChange={(e) => updateField('websiteName', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bp-launch-city"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    Launch Hub City
                  </label>
                  <input
                    id="bp-launch-city"
                    type="text"
                    value={plan.launchCity}
                    onChange={(e) => updateField('launchCity', e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bp-launch-scope"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    2. Where Will You Start?
                  </label>
                  <select
                    id="bp-launch-scope"
                    value={plan.launchScope}
                    onChange={(e) =>
                      updateField(
                        'launchScope',
                        e.target.value as BusinessRequirementsPlan['launchScope']
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="Single City Pilot">Single City Pilot (Recommended MVP)</option>
                    <option value="Across Uttar Pradesh">Across Uttar Pradesh</option>
                    <option value="Pan-India Rollout">Pan-India Rollout</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bp-fabric-model"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    3. Who Supplies the Fabric?
                  </label>
                  <select
                    id="bp-fabric-model"
                    value={plan.fabricModel}
                    onChange={(e) =>
                      updateField(
                        'fabricModel',
                        e.target.value as BusinessRequirementsPlan['fabricModel']
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="Both Options Available">Both Customer &amp; Tailergram Fabric</option>
                    <option value="Customer Provides Fabric">Customer Provides Fabric Only</option>
                    <option value="Tailergram Provides Fabric">Tailergram Provides Fabric Only</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bp-tailor-model"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    4. How Will Tailors Operate?
                  </label>
                  <select
                    id="bp-tailor-model"
                    value={plan.tailorModel}
                    onChange={(e) =>
                      updateField(
                        'tailorModel',
                        e.target.value as BusinessRequirementsPlan['tailorModel']
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="Home & Workshop Hybrid">Both Home &amp; Workshop Tailors</option>
                    <option value="All Home-Based Tailors">Home-Based Tailors Only</option>
                    <option value="Centralized Workshop Only">Centralized Workshop Only</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bp-delivery-model"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    5. Pickup &amp; Delivery System
                  </label>
                  <select
                    id="bp-delivery-model"
                    value={plan.deliveryModel}
                    onChange={(e) =>
                      updateField(
                        'deliveryModel',
                        e.target.value as BusinessRequirementsPlan['deliveryModel']
                      )
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="Separate Pickup & Delivery Partners">
                      Separate Pickup &amp; Delivery Partners
                    </option>
                    <option value="Single Partner Handles Both">Single Partner Handles Both</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#171614] mb-2">
                  6. Enabled Payment Options
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_PAYMENT_METHODS.map((method) => {
                    const active = plan.paymentMethods.includes(method);
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => togglePaymentMethod(method)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#16423C] text-white border-[#16423C]'
                            : 'bg-[#FAF9F7] text-[#5E5A52] border-[#E4E0D8] hover:border-[#16423C]'
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="bp-revenue-model"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    7. Revenue Model
                  </label>
                  <select
                    id="bp-revenue-model"
                    value={plan.revenueModel}
                    onChange={(e) =>
                      updateField(
                        'revenueModel',
                        e.target.value as BusinessRequirementsPlan['revenueModel']
                      )
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="All Combined Channels">All Combined Channels</option>
                    <option value="Percentage Commission Per Order">Percentage Commission</option>
                    <option value="Fixed Commission Per Order">Fixed Commission</option>
                    <option value="Delivery Charges & Stitching Margin">
                      Delivery + Stitching Margin
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bp-platform-scope"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    8. Platform Rollout
                  </label>
                  <select
                    id="bp-platform-scope"
                    value={plan.platformScope}
                    onChange={(e) =>
                      updateField(
                        'platformScope',
                        e.target.value as BusinessRequirementsPlan['platformScope']
                      )
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="Website First (MVP)">Website First (MVP)</option>
                    <option value="Website + Android App">Website + Android App</option>
                    <option value="Website + Android + iOS App">Website + Android + iOS</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bp-design-style"
                    className="block text-xs font-medium text-[#171614] mb-1"
                  >
                    9. Brand Aesthetic
                  </label>
                  <select
                    id="bp-design-style"
                    value={plan.designStyle}
                    onChange={(e) =>
                      updateField(
                        'designStyle',
                        e.target.value as BusinessRequirementsPlan['designStyle']
                      )
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                  >
                    <option value="Modern Atelier (Clean & Professional)">Modern Atelier</option>
                    <option value="Simple & Everyday Friendly">Simple &amp; Everyday Friendly</option>
                    <option value="Luxury Bespoke Fashion House">Luxury Fashion House</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="bp-custom-notes"
                  className="block text-xs font-medium text-[#171614] mb-1"
                >
                  10. Special Features &amp; Operational Priorities
                </label>
                <textarea
                  id="bp-custom-notes"
                  rows={2}
                  value={plan.customFeaturesNote}
                  onChange={(e) => updateField('customFeaturesNote', e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF9F7] border border-[#E4E0D8] rounded-md"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSavedNotice(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] rounded-md transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  Save Requirements
                </button>
                {savedNotice && (
                  <span className="text-xs font-medium text-[#16423C]">
                    Business blueprint saved locally.
                  </span>
                )}
              </div>
            </section>

            {/* Recommended Technology & Privacy Rules */}
            <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8]">
              <h2 className="font-editorial text-xl font-medium text-[#171614] mb-1">
                Recommended Architecture &amp; Privacy Guardrails
              </h2>
              <p className="text-xs text-[#5E5A52] mb-5">
                Designed to scale from a single-city MVP to thousands of tailors and orders.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                {RECOMMENDED_STACK.map((item) => (
                  <div
                    key={item.layer}
                    className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]"
                  >
                    <p className="text-xs text-[#5E5A52]">{item.layer}</p>
                    <p className="text-sm font-semibold text-[#171614] mt-0.5">{item.tech}</p>
                    <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">{item.purpose}</p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-[#5E5A52] leading-relaxed pt-4 border-t border-[#E4E0D8]">
                <strong className="text-[#171614]">Privacy &amp; Handover Policy:</strong> Customer
                body measurements and uploaded garment photos are restricted strictly to the
                customer, assigned tailor, and authorized admin quality team. Every pickup and final
                delivery requires 4-digit OTP confirmation.
              </p>
            </section>
          </div>

          {/* Right 5 Columns: Live Revenue Model & Operations Estimator */}
          <div className="lg:col-span-5 space-y-6">
            <section className="p-6 sm:p-7 rounded-xl bg-white border border-[#E4E0D8] space-y-5">
              <div>
                <h2 className="font-editorial text-xl font-medium text-[#171614]">
                  Unit Economics &amp; Earnings Model
                </h2>
                <p className="text-xs text-[#5E5A52] mt-0.5">
                  Adjust monthly volume and platform commission to test profitability.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="bp-avg-fee" className="font-medium text-[#171614]">
                      Average Stitching Charge
                    </label>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatINR(plan.averageStitchingFee)}
                    </span>
                  </div>
                  <input
                    id="bp-avg-fee"
                    type="range"
                    min={350}
                    max={2500}
                    step={50}
                    value={plan.averageStitchingFee}
                    onChange={(e) => updateField('averageStitchingFee', Number(e.target.value))}
                    className="w-full accent-[#16423C]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="bp-commission" className="font-medium text-[#171614]">
                      Platform Commission
                    </label>
                    <span className="font-mono font-semibold tabular-nums">
                      {plan.commissionPercent}%
                    </span>
                  </div>
                  <input
                    id="bp-commission"
                    type="range"
                    min={15}
                    max={45}
                    step={1}
                    value={plan.commissionPercent}
                    onChange={(e) => updateField('commissionPercent', Number(e.target.value))}
                    className="w-full accent-[#16423C]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label htmlFor="bp-monthly-orders" className="font-medium text-[#171614]">
                      Target Monthly Orders
                    </label>
                    <span className="font-mono font-semibold tabular-nums">
                      {plan.monthlyOrderTarget} orders / mo
                    </span>
                  </div>
                  <input
                    id="bp-monthly-orders"
                    type="range"
                    min={50}
                    max={2000}
                    step={10}
                    value={plan.monthlyOrderTarget}
                    onChange={(e) => updateField('monthlyOrderTarget', Number(e.target.value))}
                    className="w-full accent-[#16423C]"
                  />
                </div>
              </div>

              {/* Per-Order Split Table (₹500 -> ₹350 Tailor / ₹150 Platform) */}
              <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] space-y-2 text-sm">
                <p className="text-xs font-semibold text-[#171614] mb-1">
                  Per-Order Stitching Split
                </p>
                <div className="flex justify-between">
                  <span className="text-[#5E5A52]">Customer Stitching Charge</span>
                  <span className="font-mono font-medium text-[#171614] tabular-nums">
                    {formatINR(projection.perOrderStitching)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5E5A52]">Master Tailor Payout</span>
                  <span className="font-mono font-medium text-[#171614] tabular-nums">
                    {formatINR(projection.perOrderTailorPayout)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E4E0D8]">
                  <span className="font-medium text-[#16423C]">Tailergram Commission</span>
                  <span className="font-mono font-semibold text-[#16423C] tabular-nums">
                    {formatINR(projection.perOrderPlatformCommission)}
                  </span>
                </div>
              </div>

              {/* Monthly Projection KPIs */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
                  <p className="text-xs text-[#5E5A52]">Monthly GMV</p>
                  <p className="font-mono text-lg font-semibold text-[#171614] tabular-nums mt-0.5">
                    {formatINR(projection.monthlyGrossRevenue)}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
                  <p className="text-xs text-[#5E5A52]">Est. Platform Margin</p>
                  <p className="font-mono text-lg font-semibold text-[#16423C] tabular-nums mt-0.5">
                    {formatINR(projection.monthlyPlatformNetMargin)}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
                  <p className="text-xs text-[#5E5A52]">Initial Tailors Needed</p>
                  <p className="font-mono text-lg font-semibold text-[#171614] tabular-nums mt-0.5">
                    {projection.recommendedInitialTailors} tailors
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8]">
                  <p className="text-xs text-[#5E5A52]">Delivery Fleet &amp; MVP</p>
                  <p className="font-mono text-lg font-semibold text-[#171614] tabular-nums mt-0.5">
                    {projection.recommendedDeliveryPartners} riders ·{' '}
                    {projection.recommendedTimelineWeeks}w
                  </p>
                </div>
              </div>
            </section>

            {/* Optional Founder Launch Roadmap Consultation */}
            <section className="p-6 rounded-xl bg-white border border-[#E4E0D8] no-print">
              <h3 className="text-base font-semibold text-[#171614] mb-1">
                90-Day City Launch Advisor
              </h3>
              <p className="text-xs text-[#5E5A52] mb-4">
                Generate a tailored operational rollout plan based on your selections above.
              </p>
              <button
                type="button"
                onClick={handleGenerateStrategy}
                disabled={strategyLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322D] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {strategyLoading ? 'Drafting Launch Plan...' : 'Generate 90-Day Launch Roadmap'}
              </button>

              {strategyError && (
                <p role="alert" className="mt-3 text-xs text-[#B42318]">
                  {strategyError}
                </p>
              )}

              {strategyAdvice && (
                <div className="mt-4 p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] text-xs text-[#171614] whitespace-pre-line leading-relaxed">
                  {strategyAdvice}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
