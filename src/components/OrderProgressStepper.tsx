import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Package,
  PackageCheck,
  Scissors,
  ShieldCheck,
  Truck,
  UserCheck,
} from 'lucide-react';
import type { OrderStageId, StageLogEntry } from '../types/tailergram';
import { ORDER_STAGES, getStageIndex } from '../utils/tailergramLogic';

interface OrderProgressStepperProps {
  orderId: string;
  currentStage: OrderStageId;
  stageHistory: StageLogEntry[];
  expectedDeliveryDate: string;
  compact?: boolean;
}

function StageIcon({ stageId, className }: { stageId: OrderStageId; className?: string }) {
  switch (stageId) {
    case 'order_placed':
      return <ClipboardList className={className} aria-hidden="true" />;
    case 'pickup_assigned':
      return <UserCheck className={className} aria-hidden="true" />;
    case 'cloth_picked_up':
      return <Package className={className} aria-hidden="true" />;
    case 'tailor_assigned':
      return <UserCheck className={className} aria-hidden="true" />;
    case 'stitching':
      return <Scissors className={className} aria-hidden="true" />;
    case 'quality_check':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'ready_for_delivery':
      return <PackageCheck className={className} aria-hidden="true" />;
    case 'out_for_delivery':
      return <Truck className={className} aria-hidden="true" />;
    case 'delivered':
      return <CheckCircle2 className={className} aria-hidden="true" />;
  }
}

export function OrderProgressStepper({
  orderId,
  currentStage,
  stageHistory,
  expectedDeliveryDate,
  compact = false,
}: OrderProgressStepperProps) {
  const currentIdx = getStageIndex(currentStage);
  const [focusedStageId, setFocusedStageId] = useState<OrderStageId>(currentStage);

  const progressPercent = Math.round(((currentIdx + 1) / ORDER_STAGES.length) * 100);
  const activeStageMeta = ORDER_STAGES[currentIdx] ?? ORDER_STAGES[0];
  const inspectedIdx = getStageIndex(focusedStageId);
  const inspectedMeta = ORDER_STAGES[inspectedIdx] ?? activeStageMeta;
  const inspectedLog = stageHistory.find((entry) => entry.stage === inspectedMeta.id);

  const getStatusLabel = (idx: number) => {
    if (idx < currentIdx || (idx === ORDER_STAGES.length - 1 && currentIdx === ORDER_STAGES.length - 1)) {
      return 'Completed';
    }
    if (idx === currentIdx) {
      return 'In Progress';
    }
    return 'Upcoming';
  };

  return (
    <div
      data-testid="order-progress-stepper"
      className="w-full"
      aria-label={`Order #${orderId} 9-stage progress`}
    >
      {/* Top Progress Header + Linear Completion Bar */}
      <div className="mb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
          <div>
            <p className="text-xs text-[#5E5A52]">
              Current Milestone · Step {currentIdx + 1} of {ORDER_STAGES.length}
            </p>
            <h3 className="font-editorial text-xl sm:text-2xl font-medium text-[#171614] mt-0.5">
              {activeStageMeta.label}
            </h3>
          </div>
          <div className="text-right">
            <span className="font-mono text-sm font-semibold text-[#16423C] tabular-nums">
              {progressPercent}% Complete
            </span>
            <p className="text-xs text-[#5E5A52] tabular-nums">
              Est. delivery {expectedDeliveryDate}
            </p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-valuenow={currentIdx + 1}
          aria-valuemin={1}
          aria-valuemax={ORDER_STAGES.length}
          aria-label={`Order progress: ${activeStageMeta.label}`}
          className="h-2 w-full rounded-full bg-[#EFECE5] overflow-hidden"
        >
          <div
            className="h-full bg-[#16423C] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Desktop Visual 9-Stage Horizontal Stepper Rail (hidden on mobile) */}
      <div className="hidden lg:block mb-7">
        <div className="relative pt-2 pb-1">
          {/* Continuous connector line spanning exact center of node 1 to exact center of node 9 */}
          <div
            className="absolute top-[30px] left-[5.56%] right-[5.56%] h-0.5 bg-[#E4E0D8]"
            aria-hidden="true"
          >
            <div
              className="h-full bg-[#16423C] transition-all duration-300"
              style={{
                width: `${(currentIdx / (ORDER_STAGES.length - 1)) * 100}%`,
              }}
            />
          </div>

          <ol className="relative grid grid-cols-9 gap-1.5">
            {ORDER_STAGES.map((stage, idx) => {
              const status = getStatusLabel(idx);
              const isCompleted = status === 'Completed';
              const isCurrent = status === 'In Progress';
              const isSelected = focusedStageId === stage.id;

              return (
                <li key={stage.id} className="flex flex-col items-center text-center">
                  <button
                    type="button"
                    onClick={() => setFocusedStageId(stage.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={`${stage.stepNumber}. ${stage.label} (${status})`}
                    className={`group flex flex-col items-center w-full focus-visible:outline-2 rounded-md py-1 cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#FAF9F7]' : 'hover:bg-[#FAF9F7]/70'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-colors ${
                        isCompleted
                          ? 'bg-[#16423C] border-[#16423C] text-white'
                          : isCurrent
                          ? 'bg-white border-[#9A6B2F] text-[#9A6B2F] ring-4 ring-[#9A6B2F]/15'
                          : 'bg-white border-[#D6D1C7] text-[#5E5A52]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <StageIcon stageId={stage.id} className="w-4 h-4" />
                      )}
                    </span>

                    <span
                      className={`mt-2 text-[11px] leading-tight font-medium px-0.5 ${
                        isCurrent
                          ? 'text-[#171614] font-semibold'
                          : isCompleted
                          ? 'text-[#16423C]'
                          : 'text-[#5E5A52]'
                      }`}
                    >
                      {stage.label}
                    </span>

                    <span className="mt-0.5 text-[10px] text-[#5E5A52] font-mono tabular-nums">
                      0{stage.stepNumber}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Selected Stage Spotlight Panel (Desktop) */}
        <div className="mt-4 p-4 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-white border border-[#E4E0D8] flex items-center justify-center text-[#16423C] shrink-0">
              <StageIcon stageId={inspectedMeta.id} className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E5A52]">
                <span className="font-semibold text-[#171614]">
                  Stage {inspectedMeta.stepNumber}: {inspectedMeta.label}
                </span>
                <span aria-hidden="true">·</span>
                <span>{getStatusLabel(inspectedIdx)}</span>
                <span aria-hidden="true">·</span>
                <span>Handled by {inspectedMeta.owner}</span>
              </div>
              <p className="text-sm text-[#171614] mt-1">
                {inspectedLog?.note || inspectedMeta.description}
              </p>
            </div>
          </div>
          {inspectedLog && (
            <span className="text-xs font-mono text-[#5E5A52] tabular-nums whitespace-nowrap">
              {inspectedLog.timestamp}
            </span>
          )}
        </div>
      </div>

      {/* Detailed Mobile-Friendly Vertical Progress Stepper (Always shown on mobile/tablet, and shown as full log on desktop unless compact) */}
      <div className={compact ? 'lg:hidden' : ''}>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-sm font-semibold text-[#171614]">
            9-Stage Activity Timeline
          </h4>
          <span className="text-xs text-[#5E5A52] tabular-nums">
            {stageHistory.length} updates logged
          </span>
        </div>

        <ol className="space-y-0">
          {ORDER_STAGES.map((stage, idx) => {
            const status = getStatusLabel(idx);
            const isCompleted = status === 'Completed';
            const isCurrent = status === 'In Progress';
            const historyEntry = stageHistory.find((entry) => entry.stage === stage.id);

            return (
              <li
                key={stage.id}
                aria-current={isCurrent ? 'step' : undefined}
                className="relative flex gap-3.5 pb-5 last:pb-0"
              >
                {/* Vertical rail & milestone node */}
                <div className="flex flex-col items-center shrink-0">
                  <div
                    className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                      isCompleted
                        ? 'bg-[#16423C] border-[#16423C] text-white'
                        : isCurrent
                        ? 'bg-white border-[#9A6B2F] text-[#9A6B2F] ring-4 ring-[#9A6B2F]/15'
                        : 'bg-[#FAF9F7] border-[#D6D1C7] text-[#5E5A52]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <StageIcon stageId={stage.id} className="w-3.5 h-3.5" />
                    )}
                  </div>
                  {idx < ORDER_STAGES.length - 1 && (
                    <div
                      className={`w-0.5 flex-1 min-h-[28px] -mb-5 ${
                        idx < currentIdx ? 'bg-[#16423C]' : 'bg-[#E4E0D8]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Stage copy & metadata */}
                <div
                  className={`flex-1 min-w-0 pt-0.5 rounded-lg ${
                    isCurrent ? 'bg-[#FAF9F7] border border-[#E4E0D8] p-3.5 -mt-1 mb-1' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p
                      className={`text-sm font-semibold ${
                        isCompleted || isCurrent ? 'text-[#171614]' : 'text-[#5E5A52]'
                      }`}
                    >
                      {stage.stepNumber}. {stage.label}
                    </p>
                    <span
                      className={`text-xs tabular-nums ${
                        isCurrent
                          ? 'font-semibold text-[#9A6B2F]'
                          : isCompleted
                          ? 'font-medium text-[#16423C]'
                          : 'text-[#5E5A52]'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <p className="text-xs text-[#5E5A52] mt-1 leading-relaxed">
                    {historyEntry?.note || stage.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-[11px] text-[#5E5A52]">
                    <span>{stage.owner}</span>
                    {historyEntry && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{historyEntry.timestamp}</span>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
