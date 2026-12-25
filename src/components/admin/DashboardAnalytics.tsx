import React, { useEffect, useState, useMemo } from 'react';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Award,
  Clock,
  Download,
  Calendar,
  UtensilsCrossed,
} from 'lucide-react';
import { getLiveOrders, getHuts, getTables, getPayments } from '../../lib/api';
import { Order, Hut, Table, Payment } from '../../types/database';
import { formatPKR } from '../../utils/calculations';
import { ProgressCharts } from './ProgressCharts';

export const DashboardAnalytics: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [huts, setHuts] = useState<Hut[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [dateRange, setDateRange] = useState<'today' | '7days' | '30days' | 'all'>('today');

  useEffect(() => {
    Promise.all([getLiveOrders(), getHuts(), getTables(), getPayments()]).then(
      ([allOrders, allHuts, allTables, allPayments]) => {
        setOrders(allOrders);
        setHuts(allHuts);
        setTables(allTables);
        setPayments(allPayments);
      }
    );
  }, []);

  // Filter orders by date range
  const filteredOrders = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    return orders.filter((o) => {
      const orderTime = new Date(o.created_at).getTime();
      if (dateRange === 'today') {
        return orderTime >= startOfToday;
      }
      if (dateRange === '7days') {
        return orderTime >= now.getTime() - 7 * 24 * 60 * 60 * 1000;
      }
      if (dateRange === '30days') {
        return orderTime >= now.getTime() - 30 * 24 * 60 * 60 * 1000;
      }
      return true;
    });
  }, [orders, dateRange]);

  // Exclude cancelled/rejected orders from revenue
  const validOrders = filteredOrders.filter(
    (o) => o.status !== 'cancelled' && o.status !== 'rejected'
  );

  const totalSales = validOrders.reduce((acc, curr) => acc + curr.total, 0);
  const collectedRevenue = validOrders
    .filter((o) => o.is_paid || payments.some((p) => p.order_id === o.id && p.status === 'completed'))
    .reduce((acc, curr) => acc + curr.total, 0);
  const orderCount = validOrders.length;
  const aov = orderCount > 0 ? Math.round(totalSales / orderCount) : 0;

  // Occupancy rate across tables and huts
  const allDiningUnits = [...tables, ...huts];
  const occupiedUnits = allDiningUnits.filter((u) => u.status.startsWith('occupied') || u.status === 'payment_pending').length;
  const occupancyRate = allDiningUnits.length > 0 ? Math.round((occupiedUnits / allDiningUnits.length) * 100) : 0;

  // Top Selling Items
  const topItems = useMemo(() => {
    const map = new Map<string, { name: string; quantity: number; revenue: number }>();
    validOrders.forEach((o) => {
      o.items?.forEach((it) => {
        const existing = map.get(it.name_snapshot) || {
          name: it.name_snapshot,
          quantity: 0,
          revenue: 0,
        };
        existing.quantity += it.quantity;
        existing.revenue += it.item_total;
        map.set(it.name_snapshot, existing);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [validOrders]);

  // Busiest Hours breakdown (0 to 23)
  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      label: `${i % 12 === 0 ? 12 : i % 12}${i >= 12 ? 'PM' : 'AM'}`,
      count: 0,
    }));

    validOrders.forEach((o) => {
      const h = new Date(o.created_at).getHours();
      hours[h].count += 1;
    });

    // Only return daytime & night dining hours (12 PM to 1 AM)
    return hours.filter((h) => h.hour >= 12 || h.hour <= 1);
  }, [validOrders]);

  const maxHourCount = Math.max(...hourlyData.map((h) => h.count), 1);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      'Order Number',
      'Created At',
      'Table',
      'Status',
      'Customer Name',
      'Customer Phone',
      'Items Summary',
      'Subtotal (PKR)',
      'Sales Tax (PKR)',
      'Service Charge (PKR)',
      'Grand Total (PKR)',
    ];

    const rows = filteredOrders.map((o) => [
      o.order_number,
      new Date(o.created_at).toISOString(),
      `"${o.table?.name || 'Hut'}"`,
      o.status,
      `"${o.customer_name || ''}"`,
      `"${o.customer_phone || ''}"`,
      `"${o.items?.map((i) => `${i.quantity}x ${i.name_snapshot}`).join('; ') || ''}"`,
      o.subtotal,
      o.tax_amount,
      o.service_charge_amount,
      o.total,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bamboo_bites_sales_report_${dateRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold font-heading text-[#3B2A1E]">
            Operations &amp; Sales Analytics
          </h2>
          <p className="text-xs text-[#7A6455] mt-0.5">
            Realtime dining revenue, table throughput, and top dishes ordered.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Date range filter */}
          <div className="flex items-center bg-[#FFFDF9] rounded-full border border-[#E8DCCB] p-1 text-xs shadow-warm">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7days', label: '7 Days' },
                { id: '30days', label: 'Month' },
                { id: 'all', label: 'All' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setDateRange(tab.id)}
                className={`px-3 py-1.5 rounded-full font-medium transition ${
                  dateRange === tab.id
                    ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                    : 'text-[#7A6455] hover:text-[#3B2A1E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] border border-[#E8DCCB] text-[#3B2A1E] text-xs font-medium shadow-warm transition min-h-[38px]"
          >
            <Download className="w-3.5 h-3.5 text-[#6B4A32]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 4 Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#E8DCCB] shadow-warm space-y-2">
          <div className="flex items-center justify-between text-[#7A6455]">
            <span className="text-[11px] font-medium uppercase tracking-wider">Gross Sales</span>
            <div className="w-8 h-8 rounded-full bg-[#EDF2E8] text-[#7A8B5C] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums text-[#6B4A32]">
            {formatPKR(totalSales)}
          </div>
          <p className="text-[11px] text-[#5E7242] font-medium">
            Settled: {formatPKR(collectedRevenue)}
          </p>
        </div>

        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#E8DCCB] shadow-warm space-y-2">
          <div className="flex items-center justify-between text-[#7A6455]">
            <span className="text-[11px] font-medium uppercase tracking-wider">Completed Orders</span>
            <div className="w-8 h-8 rounded-full bg-[#F3EBE0] text-[#B98A5E] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums text-[#3B2A1E]">
            {orderCount}
          </div>
          <p className="text-[11px] text-[#A8947F]">Fulfilled dining sessions</p>
        </div>

        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#E8DCCB] shadow-warm space-y-2">
          <div className="flex items-center justify-between text-[#7A6455]">
            <span className="text-[11px] font-medium uppercase tracking-wider">Average Order Value</span>
            <div className="w-8 h-8 rounded-full bg-[#F5EDE4] text-[#B98A5E] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums text-[#3B2A1E]">
            {formatPKR(aov)}
          </div>
          <p className="text-[11px] text-[#A8947F]">Per table check average</p>
        </div>

        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#E8DCCB] shadow-warm space-y-2">
          <div className="flex items-center justify-between text-[#7A6455]">
            <span className="text-[11px] font-medium uppercase tracking-wider">Dining Occupancy</span>
            <div className="w-8 h-8 rounded-full bg-[#EDF2E8] text-[#7A8B5C] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-semibold tabular-nums text-[#3B2A1E]">
            {occupancyRate}%
          </div>
          <p className="text-[11px] text-[#A8947F]">
            {occupiedUnits} of {allDiningUnits.length} tables &amp; huts active
          </p>
        </div>
      </div>

      {/* Progress & Performance Charts */}
      <ProgressCharts orders={filteredOrders} payments={payments} todayRevenue={collectedRevenue} />

      {/* Visual Analytics Split: Top Selling Dishes & Busiest Dining Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Top Selling Items */}
        <div className="bg-[#FFFDF9] p-5 sm:p-6 rounded-2xl border border-[#E8DCCB] shadow-warm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="w-4 h-4 text-[#6B4A32]" />
              <h3 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider">
                Top Selling Delicacies
              </h3>
            </div>
            <span className="text-xs text-[#A8947F]">By quantity sold</span>
          </div>

          <div className="space-y-2.5 pt-1">
            {topItems.length === 0 ? (
              <p className="text-xs text-[#A8947F] py-8 text-center">No order data recorded yet.</p>
            ) : (
              topItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB]"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#6B4A32] text-[#FFFDF9] font-medium text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <span className="text-xs font-semibold text-[#3B2A1E] block">{item.name}</span>
                      <span className="text-[11px] tabular-nums text-[#7A6455]">
                        {item.quantity} plates served
                      </span>
                    </div>
                  </div>
                  <span className="text-xs tabular-nums font-semibold text-[#6B4A32]">
                    {formatPKR(item.revenue)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Busiest Dining Hours Bar Chart */}
        <div className="bg-[#FFFDF9] p-5 sm:p-6 rounded-2xl border border-[#E8DCCB] shadow-warm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#B98A5E]" />
              <h3 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider">
                Busiest Dining Hours
              </h3>
            </div>
            <span className="text-xs text-[#A8947F]">Lunch to Late Night</span>
          </div>

          <div className="space-y-2 pt-1">
            {hourlyData.map((h) => {
              const pct = (h.count / maxHourCount) * 100;
              return (
                <div key={h.hour} className="flex items-center gap-3 text-xs">
                  <span className="w-12 tabular-nums text-[11px] text-[#7A6455] shrink-0">
                    {h.label}
                  </span>
                  <div className="flex-1 bg-[#FAF6F0] border border-[#E8DCCB]/60 rounded-full h-3 overflow-hidden">
                    <div
                      className="bg-[#6B4A32] h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <span className="w-8 tabular-nums font-medium text-right text-[#3B2A1E]">
                    {h.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
