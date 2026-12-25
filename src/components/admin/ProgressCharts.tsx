import React, { useMemo } from 'react';
import { Order, Payment } from '../../types/database';
import { formatPKR } from '../../utils/calculations';

type Slice = { label: string; value: number; color: string };

const palette = {
  brown: '#6B4A32',
  olive: '#7A8B5C',
  gold: '#B88319',
  sand: '#D7C3A8',
  red: '#C2674A',
  cream: '#E8DCCB',
  dark: '#3B2A1E',
};

function DonutChart({
  slices,
  centerTop,
  centerBottom,
  size = 160,
}: {
  slices: Slice[];
  centerTop: string;
  centerBottom: string;
  size?: number;
}) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 100 100" className="shrink-0">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#F3EBE0" strokeWidth="12" />
        {total > 0 &&
          slices
            .filter((s) => s.value > 0)
            .map((s, i) => {
              const dash = (s.value / total) * circumference;
              const gap = circumference - dash;
              const rot = (offset / circumference) * 360 - 90;
              offset += dash;
              return (
                <circle
                  key={i}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="12"
                  strokeDasharray={`${dash} ${gap}`}
                  transform={`rotate(${rot} 50 50)`}
                  strokeLinecap="butt"
                />
              );
            })}
        <text x="50" y="47" textAnchor="middle" fontSize="10" fontWeight="700" fill={palette.dark}>
          {centerTop}
        </text>
        <text x="50" y="58" textAnchor="middle" fontSize="5.5" fill="#7A6455">
          {centerBottom}
        </text>
      </svg>
      <div className="w-full space-y-1.5">
        {slices.map((s) => (
          <div key={s.label} className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              <span className="text-[#7A6455] truncate">{s.label}</span>
            </div>
            <span className="font-semibold tabular-nums text-[#3B2A1E] ml-2">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgressRing({
  label,
  value,
  total,
  color,
  suffix,
}: {
  label: string;
  value: number;
  total: number;
  color: string;
  suffix?: string;
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const radius = 34;
  const c = 2 * Math.PI * radius;
  const dash = (pct / 100) * c;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="96" height="96" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="#F3EBE0" strokeWidth="8" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={`${dash} ${c - dash}`}
          transform="rotate(-90 40 40)"
          strokeLinecap="round"
        />
        <text x="40" y="43" textAnchor="middle" fontSize="12" fontWeight="700" fill={palette.dark}>
          {pct}%
        </text>
      </svg>
      <div className="text-center">
        <div className="text-xs font-medium text-[#3B2A1E]">{label}</div>
        <div className="text-[11px] text-[#7A6455] tabular-nums">
          {value}/{total}{suffix ? ` ${suffix}` : ''}
        </div>
      </div>
    </div>
  );
}

function HorizontalBars({
  title,
  rows,
  max,
  valueLabel,
}: {
  title: string;
  rows: { label: string; value: number; color: string }[];
  max: number;
  valueLabel?: (v: number) => string;
}) {
  const safeMax = Math.max(max, 1);
  return (
    <div className="space-y-3">
      <h4 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider">{title}</h4>
      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.label} className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#7A6455]">{r.label}</span>
              <span className="font-semibold tabular-nums text-[#3B2A1E]">
                {valueLabel ? valueLabel(r.value) : r.value}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#F3EBE0] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(r.value > 0 ? 4 : 0, (r.value / safeMax) * 100)}%`, backgroundColor: r.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const ProgressCharts: React.FC<{
  orders: Order[];
  payments: Payment[];
  todayRevenue: number;
}> = ({ orders, payments, todayRevenue }) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysOrders = useMemo(
    () => orders.filter((o) => o.created_at.slice(0, 10) === todayStr),
    [orders, todayStr]
  );

  const statusSlices: Slice[] = [
    { label: 'Placed', value: todaysOrders.filter((o) => o.status === 'placed' || o.status === 'pending').length, color: palette.gold },
    { label: 'Accepted', value: todaysOrders.filter((o) => o.status === 'accepted').length, color: '#A07A52' },
    { label: 'Preparing', value: todaysOrders.filter((o) => o.status === 'preparing').length, color: '#B98A5E' },
    { label: 'Ready', value: todaysOrders.filter((o) => o.status === 'ready').length, color: '#8FA06A' },
    { label: 'Served', value: todaysOrders.filter((o) => o.status === 'served').length, color: palette.olive },
    { label: 'Completed', value: todaysOrders.filter((o) => o.status === 'completed').length, color: palette.brown },
    { label: 'Cancelled', value: todaysOrders.filter((o) => o.status === 'cancelled' || o.status === 'rejected').length, color: palette.red },
  ];

  const validToday = todaysOrders.filter((o) => o.status !== 'cancelled' && o.status !== 'rejected');
  const paidCount = validToday.filter((o) => o.is_paid).length;
  const unpaidCount = validToday.length - paidCount;

  const paymentSlices: Slice[] = [
    { label: 'Paid', value: paidCount, color: palette.olive },
    { label: 'Unpaid', value: unpaidCount, color: palette.red },
  ];

  const completedCount = todaysOrders.filter((o) => o.status === 'completed').length;
  const servedOrDone = todaysOrders.filter((o) => o.status === 'served' || o.status === 'completed').length;

  // Last 7 days revenue
  const last7 = useMemo(() => {
    const days: { label: string; key: string; revenue: number; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayOrders = orders.filter((o) => o.created_at.slice(0, 10) === key && o.status !== 'cancelled' && o.status !== 'rejected');
      const revenue = dayOrders.reduce((a, o) => a + (o.total || 0), 0);
      days.push({ label, key, revenue, count: dayOrders.length });
    }
    return days;
  }, [orders]);

  const maxRevenue = Math.max(...last7.map((d) => d.revenue), 1);
  const maxCount = Math.max(...last7.map((d) => d.count), 1);

  const totalOrdersAll = orders.length;
  const cancelledAll = orders.filter((o) => o.status === 'cancelled' || o.status === 'rejected').length;
  const completedAll = orders.filter((o) => o.status === 'completed').length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#3B2A1E]">Progress &amp; Performance</h2>
          <p className="text-[11px] text-[#7A6455] mt-0.5">Live charts for today and the last 7 days.</p>
        </div>
        <span className="text-[11px] text-[#A8947F]">Today: {todayStr}</span>
      </div>

      {/* Rings */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5">
        <h4 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider mb-4">Today's completion</h4>
        <div className="grid grid-cols-3 gap-2 sm:gap-6">
          <ProgressRing label="Completed" value={completedCount} total={validToday.length} color={palette.olive} suffix="orders" />
          <ProgressRing label="Paid" value={paidCount} total={validToday.length} color={palette.brown} suffix="orders" />
          <ProgressRing label="Served+" value={servedOrDone} total={validToday.length} color={palette.gold} suffix="orders" />
        </div>
      </div>

      {/* Donuts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5">
          <h4 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider mb-4">Order status (today)</h4>
          <DonutChart
            slices={statusSlices}
            centerTop={String(todaysOrders.length)}
            centerBottom="orders"
          />
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5">
          <h4 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider mb-4">Payment status (today)</h4>
          <DonutChart
            slices={paymentSlices}
            centerTop={formatPKR(todayRevenue)}
            centerBottom="collected"
          />
        </div>
      </div>

      {/* 7-day charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5">
          <HorizontalBars
            title="Revenue (last 7 days)"
            rows={last7.map((d) => ({ label: d.label, value: d.revenue, color: palette.brown }))}
            max={maxRevenue}
            valueLabel={(v) => formatPKR(v)}
          />
        </div>
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5">
          <HorizontalBars
            title="Orders (last 7 days)"
            rows={last7.map((d) => ({ label: d.label, value: d.count, color: palette.olive }))}
            max={maxCount}
          />
        </div>
      </div>

      {/* Overall health */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5">
        <h4 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider mb-4">Overall order health</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB]">
            <div className="text-[11px] text-[#7A6455]">Total orders</div>
            <div className="text-2xl font-semibold font-heading text-[#3B2A1E] tabular-nums">{totalOrdersAll}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB]">
            <div className="text-[11px] text-[#7A6455]">Completed (all time)</div>
            <div className="text-2xl font-semibold font-heading text-[#7A8B5C] tabular-nums">{completedAll}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB]">
            <div className="text-[11px] text-[#7A6455]">Cancelled / Rejected</div>
            <div className="text-2xl font-semibold font-heading text-[#C2674A] tabular-nums">{cancelledAll}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
