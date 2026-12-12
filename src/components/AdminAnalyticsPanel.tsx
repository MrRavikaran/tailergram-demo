import { useMemo } from 'react';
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
import type { TailoringOrder } from '../types/tailergram';
import {
  type AdminRevenueBarPoint,
  buildAdminAnalytics,
  formatINR,
} from '../utils/tailergramLogic';

interface AdminAnalyticsPanelProps {
  orders: TailoringOrder[];
}

interface AdminTooltipItem {
  payload?: AdminRevenueBarPoint;
}

function AdminRevenueTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: AdminTooltipItem[];
}) {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }

  const pt = payload[0].payload;
  return (
    <div className="p-3 rounded-lg bg-white border border-[#DCD6CB] shadow-[0_12px_28px_-12px_rgba(23,22,20,0.22)] text-xs space-y-1.5 min-w-[210px]">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono font-semibold text-[#16423C]">{pt.label}</span>
        <span className="text-[11px] text-[#5E5A52] truncate max-w-[120px]">{pt.customerName}</span>
      </div>
      <p className="font-medium text-[#171614] truncate max-w-[220px]">{pt.garmentName}</p>
      <div className="pt-1.5 border-t border-[#E4E0D8] space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Tailor Payout</span>
          <span className="font-mono font-semibold text-[#16423C]">
            {formatINR(pt.tailorPayout)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Platform Commission</span>
          <span className="font-mono font-semibold text-[#9A6B2F]">
            {formatINR(pt.platformCommission)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Delivery Payout</span>
          <span className="font-mono text-[#5E5A52]">{formatINR(pt.deliveryPayout)}</span>
        </div>
        <div className="flex justify-between gap-4 pt-1 border-t border-dashed border-[#E4E0D8]">
          <span className="text-[#171614] font-medium">Order Total</span>
          <span className="font-mono font-semibold text-[#171614]">
            {formatINR(pt.totalAmount)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function AdminAnalyticsPanel({ orders }: AdminAnalyticsPanelProps) {
  const analytics = useMemo(() => buildAdminAnalytics(orders), [orders]);

  return (
    <section
      data-testid="admin-analytics-panel"
      aria-label="Master Admin Financial and Pipeline Analytics"
      className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-dashed border-[#E4E0D8]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] font-semibold text-[#9A6B2F] mb-1">
            Studio Revenue &amp; Operations
          </p>
          <h3 className="font-editorial text-xl sm:text-2xl font-medium text-[#171614]">
            Order Economics &amp; Live Stage Pipeline
          </h3>
          <p className="text-xs text-[#5E5A52] mt-1">
            Live breakdown of tailor payouts, platform commission, and fulfillment progress across active orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5E5A52] tabular-nums">
          <span>
            Avg Order:{' '}
            <strong className="font-mono text-[#171614]">
              {formatINR(analytics.averageOrderValue)}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#D8D1C5]">
            ·
          </span>
          <span>
            Prepaid:{' '}
            <strong className="font-mono text-[#16423C]">
              {formatINR(analytics.prepaidTotal)}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#D8D1C5]">
            ·
          </span>
          <span>
            COD Pending:{' '}
            <strong className="font-mono text-[#9A6B2F]">
              {formatINR(analytics.codPendingTotal)}
            </strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Columns: Stacked Revenue Split Bar Chart */}
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-col justify-between min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-semibold text-[#171614]">
                Revenue Split by Order
              </h4>
              <p className="text-[11px] text-[#5E5A52] mt-0.5">
                Tailor share, studio commission, and doorstep logistics per order
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5E5A52]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#16423C]" aria-hidden="true" />
                Tailor
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#9A6B2F]" aria-hidden="true" />
                Commission
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D7C3A1]" aria-hidden="true" />
                Delivery
              </span>
            </div>
          </div>

          {analytics.revenueSeries.length > 0 ? (
            <div data-testid="admin-revenue-barchart" className="w-full h-[240px] min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.revenueSeries}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  barCategoryGap="26%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" vertical={false} />
                  <XAxis
                    dataKey="label"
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
                    content={<AdminRevenueTooltip />}
                  />
                  <Bar
                    dataKey="tailorPayout"
                    stackId="rev"
                    name="Tailor Payout"
                    fill="#16423C"
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="platformCommission"
                    stackId="rev"
                    name="Platform Commission"
                    fill="#9A6B2F"
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="deliveryPayout"
                    stackId="rev"
                    name="Delivery Payout"
                    fill="#D7C3A1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-xs text-[#5E5A52]">
              Place or activate an order to view revenue economics.
            </div>
          )}
        </div>

        {/* Right 5 Columns: Pipeline Stage Donut */}
        <div className="lg:col-span-5 p-4 sm:p-5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-col justify-between min-w-0">
          <div>
            <h4 className="text-sm font-semibold text-[#171614]">Order Fulfillment Pipeline</h4>
            <p className="text-[11px] text-[#5E5A52] mt-0.5">
              Distribution across pickup, studio stitching, transit, and delivered stages
            </p>
          </div>

          {analytics.stageSlices.length > 0 ? (
            <>
              <div
                data-testid="admin-pipeline-piechart"
                className="relative w-full h-[185px] min-w-0 my-1"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.stageSlices}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                      stroke="#FAF9F7"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {analytics.stageSlices.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown) => `${Number(value) || 0} orders`}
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
                    Orders
                  </span>
                  <span className="font-mono text-lg font-semibold text-[#171614] tabular-nums">
                    {analytics.totalNonRefundedOrders}
                  </span>
                </div>
              </div>

              <dl className="space-y-2 pt-3 border-t border-[#E4E0D8] text-xs">
                {analytics.stageSlices.map((slice) => (
                  <div key={slice.name} className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-2 text-[#171614]">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: slice.color }}
                        aria-hidden="true"
                      />
                      <span>{slice.name}</span>
                    </dt>
                    <dd className="font-mono font-semibold text-[#171614] tabular-nums">
                      {slice.value} {slice.value === 1 ? 'order' : 'orders'}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-xs text-[#5E5A52]">
              No active orders in the fulfillment pipeline yet.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
