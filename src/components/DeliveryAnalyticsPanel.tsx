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
import type { DeliveryPartnerProfile, TailoringOrder } from '../types/tailergram';
import {
  type DeliveryPartnerBarPoint,
  buildDeliveryPartnerAnalytics,
  formatINR,
} from '../utils/tailergramLogic';

interface DeliveryAnalyticsPanelProps {
  orders: TailoringOrder[];
  partners: DeliveryPartnerProfile[];
  selectedPartner?: DeliveryPartnerProfile;
}

interface FleetTooltipItem {
  payload?: DeliveryPartnerBarPoint;
}

function FleetBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: FleetTooltipItem[];
}) {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }

  const pt = payload[0].payload;
  return (
    <div className="p-3 rounded-lg bg-white border border-[#DCD6CB] shadow-[0_12px_28px_-12px_rgba(23,22,20,0.22)] text-xs space-y-1.5 min-w-[200px]">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-[#171614]">{pt.fullName}</span>
      </div>
      <p className="text-[11px] text-[#5E5A52]">{pt.zone}</p>
      <div className="pt-1.5 border-t border-[#E4E0D8] space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Pickups Completed</span>
          <span className="font-mono font-semibold text-[#16423C]">{pt.pickupsCompleted}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Deliveries Completed</span>
          <span className="font-mono font-semibold text-[#9A6B2F]">{pt.deliveriesCompleted}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#5E5A52]">Active Queue</span>
          <span className="font-mono text-[#5E5A52]">{pt.activeQueue}</span>
        </div>
        <div className="flex justify-between gap-4 pt-1 border-t border-dashed border-[#E4E0D8]">
          <span className="text-[#171614] font-medium">Trip Earnings</span>
          <span className="font-mono font-semibold text-[#16423C]">
            {formatINR(pt.earningsInr)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function DeliveryAnalyticsPanel({
  orders,
  partners,
  selectedPartner,
}: DeliveryAnalyticsPanelProps) {
  const analytics = useMemo(
    () => buildDeliveryPartnerAnalytics(orders, partners, selectedPartner?.id),
    [orders, partners, selectedPartner?.id]
  );

  return (
    <section
      data-testid="delivery-analytics-panel"
      aria-label="Delivery Fleet Dispatch Analytics"
      className="p-6 rounded-xl bg-white border border-[#E4E0D8] space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-dashed border-[#E4E0D8]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] font-semibold text-[#9A6B2F] mb-1">
            Doorstep Logistics Analytics
          </p>
          <h3 className="font-editorial text-xl sm:text-2xl font-medium text-[#171614]">
            Fleet Trip Activity &amp; Route Workload
          </h3>
          <p className="text-xs text-[#5E5A52] mt-1">
            Compare completed pickups, final deliveries, and active doorstep queue across approved Ghaziabad &amp; NCR partners.
          </p>
        </div>

        <p className="text-xs text-[#5E5A52] tabular-nums">
          Fleet Payouts Logged:{' '}
          <strong className="font-mono text-[#16423C]">
            {formatINR(analytics.fleetTotalEarnings)}
          </strong>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Columns: Fleet Trips Bar Chart */}
        <div className="lg:col-span-7 p-4 sm:p-5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-col justify-between min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-semibold text-[#171614]">
                Trips by Delivery Partner
              </h4>
              <p className="text-[11px] text-[#5E5A52] mt-0.5">
                Completed pickups, finished deliveries, and active queue
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5E5A52]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#16423C]" aria-hidden="true" />
                Pickups
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#9A6B2F]" aria-hidden="true" />
                Deliveries
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D7C3A1]" aria-hidden="true" />
                Active Queue
              </span>
            </div>
          </div>

          {analytics.partnerComparison.length > 0 ? (
            <div data-testid="delivery-fleet-barchart" className="w-full h-[220px] min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.partnerComparison}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  barCategoryGap="28%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D8" vertical={false} />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fill: '#5E5A52', fontSize: 11 }}
                    axisLine={{ stroke: '#DCD6CB' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#5E5A52', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(22, 66, 60, 0.06)' }}
                    content={<FleetBarTooltip />}
                  />
                  <Bar
                    dataKey="pickupsCompleted"
                    stackId="trips"
                    name="Pickups Completed"
                    fill="#16423C"
                    maxBarSize={42}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="deliveriesCompleted"
                    stackId="trips"
                    name="Deliveries Completed"
                    fill="#9A6B2F"
                    maxBarSize={42}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="activeQueue"
                    stackId="trips"
                    name="Active Queue"
                    fill="#D7C3A1"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={42}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-xs text-[#5E5A52]">
              Approve a delivery partner in Admin Console to view fleet charts.
            </div>
          )}
        </div>

        {/* Right 5 Columns: Selected Partner Workload Mix */}
        <div className="lg:col-span-5 p-4 sm:p-5 rounded-lg bg-[#FAF9F7] border border-[#E4E0D8] flex flex-col justify-between min-w-0">
          <div>
            <h4 className="text-sm font-semibold text-[#171614]">
              Partner Workload Split
            </h4>
            <p className="text-[11px] text-[#5E5A52] mt-0.5">
              {selectedPartner ? `${selectedPartner.name} · ${selectedPartner.zone}` : 'Active partner'}
            </p>
          </div>

          {analytics.selectedPartnerMix.length > 0 ? (
            <>
              <div
                data-testid="delivery-workload-piechart"
                className="relative w-full h-[175px] min-w-0 my-1"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.selectedPartnerMix}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={70}
                      paddingAngle={3}
                      stroke="#FAF9F7"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {analytics.selectedPartnerMix.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown) => `${Number(value) || 0} trips`}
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
                    Trips
                  </span>
                  <span className="font-mono text-lg font-semibold text-[#171614] tabular-nums">
                    {analytics.selectedTotalTrips}
                  </span>
                </div>
              </div>

              <dl className="space-y-2 pt-3 border-t border-[#E4E0D8] text-xs">
                {analytics.selectedPartnerMix.map((slice) => (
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
                      {slice.value} {slice.value === 1 ? 'trip' : 'trips'}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-xs text-[#5E5A52] text-center px-4">
              No pickup or delivery trips logged for {selectedPartner?.name ?? 'this partner'} yet.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
