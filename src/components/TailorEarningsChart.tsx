import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TailoringOrder, TailorProfile } from '../types/tailergram';
import {
  buildTailorEarningsBreakdown,
  formatINR,
} from '../utils/tailergramLogic';

interface TailorEarningsChartProps {
  orders: TailoringOrder[];
  tailors: TailorProfile[];
  selectedTailor?: TailorProfile;
  commissionPercent: number;
}

type EarningsChartScope = 'selected' | 'studio';

interface EarningsBarPoint {
  xLabel: string;
  title: string;
  subtitle: string;
  tailorPayout: number;
  platformShare: number;
  grossAmount: number;
}

interface TooltipPayloadItem {
  payload?: EarningsBarPoint;
}

function CustomOrderTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }

  const point = payload[0].payload;
  return (
    <div className="p-3 rounded-lg bg-white border border-[#DCD6CB] shadow-[0_12px_28px_-12px_rgba(23,22,20,0.22)] text-xs space-y-1.5 min-w-[200px]">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono font-semibold text-[#16423C]">{point.xLabel}</span>
        <span className="text-[11px] text-[#9A6B2F] font-medium">{point.subtitle}</span>
      </div>
      <p className="font-medium text-[#171614] truncate max-w-[220px]">{point.title}</p>
      <div className="pt-1.5 border-t border-[#E4E0D8] space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Tailor Payout</span>
          <span className="font-mono font-semibold text-[#16423C]">
            {formatINR(point.tailorPayout)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Platform Share</span>
          <span className="font-mono text-[#5E5A52]">{formatINR(point.platformShare)}</span>
        </div>
        <div className="flex justify-between gap-4 pt-1 border-t border-dashed border-[#E4E0D8]">
          <span className="text-[#171614] font-medium">Gross Stitching</span>
          <span className="font-mono font-semibold text-[#171614]">
            {formatINR(point.grossAmount)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function TailorEarningsChart({
  orders,
  tailors,
  selectedTailor,
  commissionPercent,
}: TailorEarningsChartProps) {
  const [scope, setScope] = useState<EarningsChartScope>('selected');

  const breakdown = useMemo(
    () => buildTailorEarningsBreakdown(orders, tailors, selectedTailor?.id),
    [orders, tailors, selectedTailor?.id]
  );

  const tailorSharePercent = Math.max(0, Math.min(100, 100 - commissionPercent));

  const barData: EarningsBarPoint[] = useMemo(() => {
    if (scope === 'selected') {
      return breakdown.orderSeries.map((pt) => ({
        xLabel: pt.label,
        title: pt.garmentName,
        subtitle: pt.stageLabel,
        tailorPayout: pt.tailorPayout,
        platformShare: pt.platformShare,
        grossAmount: pt.stitchingCharge,
      }));
    }
    return breakdown.studioComparison.map((pt) => ({
      xLabel: pt.shortName,
      title: pt.fullName,
      subtitle: `${pt.orderCount} ${pt.orderCount === 1 ? 'order' : 'orders'}`,
      tailorPayout: pt.tailorPayout,
      platformShare: pt.platformShare,
      grossAmount: pt.tailorPayout + pt.platformShare,
    }));
  }, [scope, breakdown]);

  return (
    <section
      data-testid="tailor-earnings-breakdown"
      aria-label="Tailor Visual Earnings Breakdown"
      className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-6"
    >
      {/* Header + Scope Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-dashed border-[#E4E0D8]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] font-semibold text-[#9A6B2F] mb-1">
            Earnings Analytics · {tailorSharePercent}% Tailor Share
          </p>
          <h3 className="font-editorial text-xl sm:text-2xl font-medium text-[#171614]">
            Visual Earnings Breakdown
          </h3>
          <p className="text-xs text-[#5E5A52] mt-1">
            {scope === 'selected' && selectedTailor
              ? `Order-by-order payout split and settlement status for ${selectedTailor.name}.`
              : 'Side-by-side earnings comparison across all approved Tailergram master tailors.'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Earnings breakdown view scope"
          className="inline-flex self-start md:self-auto p-1 rounded-md bg-[#F2F0EC] border border-[#E4E0D8]"
        >
          <button
            type="button"
            data-testid="earnings-scope-selected"
            aria-pressed={scope === 'selected'}
            onClick={() => setScope('selected')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'selected'
                ? 'bg-[#16423C] text-white'
                : 'text-[#5E5A52] hover:text-[#171614]'
            }`}
          >
            Selected Tailor
          </button>
          <button
            type="button"
            data-testid="earnings-scope-studio"
            aria-pressed={scope === 'studio'}
            onClick={() => setScope('studio')}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              scope === 'studio'
                ? 'bg-[#16423C] text-white'
                : 'text-[#5E5A52] hover:text-[#171614]'
            }`}
          >
            All Studio Tailors
          </button>
        </div>
      </div>

      {/* 2-Column Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Columns: Stacked Bar Chart (Tailor Net Payout vs Platform Share) */}
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-col justify-between min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-semibold text-[#171614]">
                {scope === 'selected'
                  ? 'Payout vs. Platform Share by Order'
                  : 'Payout Comparison Across Approved Tailors'}
              </h4>
              <p className="text-[11px] text-[#5E5A52] mt-0.5">
                {scope === 'selected'
                  ? `Average net payout: ${formatINR(breakdown.averagePerOrder)} / order`
                  : `${breakdown.studioComparison.length} active studio partners`}
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#5E5A52]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#16423C]" aria-hidden="true" />
                Tailor Payout
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D7C3A1]" aria-hidden="true" />
                Platform Share
              </span>
            </div>
          </div>

          {barData.length > 0 ? (
            <div data-testid="tailor-earnings-barchart" className="w-full h-[240px] min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  barCategoryGap="28%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" vertical={false} />
                  <XAxis
                    dataKey="xLabel"
                    interval={barData.length <= 5 ? 0 : 'preserveEnd'}
                    tick={{ fill: '#5E5A52', fontSize: 11 }}
                    axisLine={{ stroke: '#DCD6CB' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(val: number) => `₹${val}`}
                    tick={{ fill: '#5E5A52', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(22, 66, 60, 0.06)' }}
                    content={<CustomOrderTooltip />}
                  />
                  <Bar
                    dataKey="tailorPayout"
                    stackId="earnings"
                    name="Tailor Payout"
                    fill="#16423C"
                    radius={[0, 0, 0, 0]}
                    maxBarSize={46}
                  />
                  <Bar
                    dataKey="platformShare"
                    stackId="earnings"
                    name="Platform Share"
                    fill="#D7C3A1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={46}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[240px] flex flex-col items-center justify-center text-center px-4">
              <p className="text-sm font-medium text-[#171614]">
                No assigned orders for {selectedTailor?.name ?? 'this tailor'} yet
              </p>
              <p className="text-xs text-[#5E5A52] mt-1 mb-3 max-w-[36ch]">
                Assign garments from the Admin Console to populate per-order earnings charts.
              </p>
              <button
                type="button"
                onClick={() => setScope('studio')}
                className="px-3.5 py-1.5 text-xs font-medium text-[#16423C] bg-white border border-[#DCD6CB] hover:border-[#16423C] rounded-md cursor-pointer"
              >
                Compare All Studio Tailors
              </button>
            </div>
          )}
        </div>

        {/* Right 5 Columns: Payout Settlement Split Donut Chart */}
        <div className="lg:col-span-5 p-4 sm:p-5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-col justify-between min-w-0">
          <div>
            <h4 className="text-sm font-semibold text-[#171614]">Payout Settlement Status</h4>
            <p className="text-[11px] text-[#5E5A52] mt-0.5">
              {selectedTailor ? selectedTailor.name : 'Active tailor'} · Settled vs. in-progress
              payouts
            </p>
          </div>

          {breakdown.statusSlices.length > 0 ? (
            <>
              <div
                data-testid="tailor-earnings-piechart"
                className="relative w-full h-[185px] min-w-0 my-1"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdown.statusSlices}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                      stroke="#FAF9F7"
                      strokeWidth={2}
                    >
                      {breakdown.statusSlices.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown) => formatINR(Number(value) || 0)}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCD6CB',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-[#5E5A52] font-medium">
                    Net Share
                  </span>
                  <span
                    data-testid="tailor-earnings-donut-total"
                    className="font-mono text-base font-semibold text-[#171614] tabular-nums"
                  >
                    {formatINR(breakdown.totalTailorPayout)}
                  </span>
                </div>
              </div>

              <dl className="space-y-2 pt-3 border-t border-[#E4E0D8] text-xs">
                {breakdown.statusSlices.map((slice) => {
                  const pct =
                    breakdown.totalTailorPayout > 0
                      ? Math.round((slice.value / breakdown.totalTailorPayout) * 100)
                      : 0;
                  return (
                    <div key={slice.name} className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-2 text-[#171614] min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: slice.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{slice.name}</span>
                        <span className="text-[11px] text-[#5E5A52] shrink-0">
                          ({slice.orderCount})
                        </span>
                      </dt>
                      <dd className="font-mono font-semibold text-[#171614] tabular-nums shrink-0">
                        {formatINR(slice.value)}{' '}
                        <span className="text-[11px] font-normal text-[#5E5A52]">({pct}%)</span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-center px-3">
              <p className="font-mono text-lg font-semibold text-[#171614] tabular-nums">₹0</p>
              <p className="text-xs text-[#5E5A52] mt-1">
                Settled and in-progress payout shares will appear here once jobs are assigned.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
