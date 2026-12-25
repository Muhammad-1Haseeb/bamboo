import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  Clock,
  CheckCircle,
  Flame,
  BellRing,
  Utensils,
  XCircle,
  AlertCircle,
  Bell,
  Receipt,
  User,
  Phone,
  Check,
  RefreshCw,
  Search,
  Filter,
  Volume2,
  ChevronDown,
  ChevronRight,
  Timer,
  TrendingUp,
  Package,
  Truck,
} from 'lucide-react';
import {
  getLiveOrders,
  advanceOrderStatus,
  getServiceRequests,
  acknowledgeServiceRequest,
  resolveServiceRequest,
  subscribeToOrders,
  subscribeToServiceRequests,
} from '../../lib/api';
import { Order, OrderStatus, ServiceRequest } from '../../types/database';
import { useAuth } from '../../context/AuthContext';
import { formatPKR } from '../../utils/calculations';
import { playOrderBellChime } from '../../utils/audioAlert';

type KpiFilter = 'all' | 'new' | 'late' | 'inkitchen' | 'ready' | 'delivered';

const ESTIMATED_PREP_MIN = 25;

function elapsedMinutes(order: Order): number {
  return Math.round((Date.now() - new Date(order.created_at).getTime()) / (1000 * 60));
}

function isLate(order: Order): boolean {
  const status = order.status;
  if (status === 'served' || status === 'completed' || status === 'cancelled' || status === 'rejected') return false;
  return elapsedMinutes(order) > ESTIMATED_PREP_MIN;
}

export const LiveOrdersBoard: React.FC = () => {
  const { role } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [mobileActiveStatus, setMobileActiveStatus] = useState<OrderStatus>('placed');
  const [deliveredOpen, setDeliveredOpen] = useState(false);
  const [kpiFilter, setKpiFilter] = useState<KpiFilter>('all');
  const [syncing, setSyncing] = useState(false);

  const previousOrderCount = useRef<number>(0);
  const [now, setNow] = useState(Date.now());

  // Tick clock for live time + prep bars
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const fetchData = async () => {
    setSyncing(true);
    try {
      const [allOrders, allRequests] = await Promise.all([getLiveOrders(), getServiceRequests()]);
      setOrders(allOrders);
      setRequests(allRequests);
      if (previousOrderCount.current > 0 && allOrders.length > previousOrderCount.current) {
        playOrderBellChime();
      }
      previousOrderCount.current = allOrders.length;
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
      setTimeout(() => setSyncing(false), 600);
    }
  };

  useEffect(() => {
    fetchData();
    const unsubOrders = subscribeToOrders((newOrders) => {
      setOrders(newOrders);
      if (newOrders.length > previousOrderCount.current) playOrderBellChime();
      previousOrderCount.current = newOrders.length;
    });
    const unsubRequests = subscribeToServiceRequests((newReqs) => setRequests(newReqs));
    const interval = setInterval(fetchData, 8000);
    return () => {
      unsubOrders();
      unsubRequests();
      clearInterval(interval);
    };
  }, []);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus, reason?: string) => {
    try {
      await advanceOrderStatus(orderId, nextStatus, reason, role);
      await fetchData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update order status');
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingOrderId) return;
    try {
      await advanceOrderStatus(rejectingOrderId, 'rejected', rejectionReason.trim() || 'Kitchen at maximum capacity', role);
      setRejectingOrderId(null);
      setRejectionReason('');
      await fetchData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to reject order');
    }
  };

  const handleAcknowledgeRequest = async (requestId: string) => {
    try {
      await acknowledgeServiceRequest(requestId);
      await fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleResolveRequest = async (requestId: string) => {
    try {
      await resolveServiceRequest(requestId, 'completed');
      await fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const activeRequests = requests.filter((r) => r.status === 'pending' || r.status === 'in_progress');

  // KPI counts
  const kpis = useMemo(() => {
    const live = orders.filter((o) => !['completed', 'cancelled', 'rejected'].includes(o.status));
    const newTickets = orders.filter((o) => o.status === 'placed' || o.status === 'pending');
    const inKitchen = orders.filter((o) => o.status === 'accepted' || o.status === 'preparing');
    const ready = orders.filter((o) => o.status === 'ready');
    const late = orders.filter(isLate);
    const deliveredToday = orders.filter((o) => {
      if (o.status !== 'served' && o.status !== 'completed') return false;
      const d = new Date(o.created_at);
      const today = new Date();
      return d.toDateString() === today.toDateString();
    });
    const prepTimes = orders
      .filter((o) => o.status === 'served' || o.status === 'completed')
      .map((o) => elapsedMinutes(o))
      .filter((m) => m > 0);
    const avgPrep = prepTimes.length ? Math.round(prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length) : 0;
    return { live: live.length, newTickets: newTickets.length, inKitchen: inKitchen.length, ready: ready.length, late: late.length, deliveredToday: deliveredToday.length, avgPrep };
  }, [orders, now]);

  // Apply KPI filter
  const filteredOrders = useMemo(() => {
    switch (kpiFilter) {
      case 'new':
        return orders.filter((o) => o.status === 'placed' || o.status === 'pending');
      case 'late':
        return orders.filter(isLate);
      case 'inkitchen':
        return orders.filter((o) => o.status === 'accepted' || o.status === 'preparing');
      case 'ready':
        return orders.filter((o) => o.status === 'ready');
      case 'delivered':
        return orders.filter((o) => o.status === 'served' || o.status === 'completed');
      default:
        return orders;
    }
  }, [orders, kpiFilter]);

  // Columns
  const columns = [
    { key: 'new', status: 'placed' as OrderStatus, title: 'New Placed', accent: 'from-[#B98A5E] to-[#C2674A]' },
    { key: 'accepted', status: 'accepted' as OrderStatus, title: 'Accepted', accent: 'from-[#B88319] to-[#D4A53A]' },
    { key: 'preparing', status: 'preparing' as OrderStatus, title: 'Preparing', accent: 'from-[#7A8B5C] to-[#9FB37A]' },
    { key: 'ready', status: 'ready' as OrderStatus, title: 'Ready for Dispatch', accent: 'from-[#5E7242] to-[#7A8B5C]' },
  ];

  const colOrders = (colStatus: OrderStatus) =>
    filteredOrders.filter((o) => (colStatus === 'placed' ? o.status === 'placed' || o.status === 'pending' : o.status === colStatus));

  const deliveredOrders = filteredOrders.filter((o) => o.status === 'served' || o.status === 'completed');

  const visibleColumns = role === 'kitchen'
    ? columns.filter((c) => c.key === 'preparing' || c.key === 'ready')
    : columns;

  const renderOrderCard = (order: Order) => {
    const elapsed = elapsedMinutes(order);
    const recent = Date.now() - new Date(order.created_at).getTime() < 8000;
    const late = isLate(order);
    const prepPct = Math.min(100, Math.round((elapsed / ESTIMATED_PREP_MIN) * 100));
    const prepColor = prepPct < 50 ? 'bg-[#7A8B5C]' : prepPct < 80 ? 'bg-[#B88319]' : 'bg-[#C2674A]';

    return (
      <div
        key={order.id}
        className={`bb-card group relative bg-[#FFFDF9]/80 backdrop-blur-sm rounded-xl p-4 border border-[#E8DCCB] shadow-warm space-y-3 hover:border-[#B98A5E] transition-all ${recent ? 'bb-shimmer' : ''} ${late ? 'ring-1 ring-[#C2674A]/40' : ''}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#6B4A32] tabular-nums font-body">#{order.order_number}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] font-medium text-xs font-body">
                {order.table?.table_number || order.hut?.hut_number || order.hut?.name || 'Hut'}
              </span>
            </div>
            <p className="text-xs font-medium text-[#7A6455] mt-0.5 font-body">{order.table?.name || order.hut?.name || 'Cabana'}</p>
          </div>
          <span className={`text-[11px] tabular-nums font-medium px-2 py-0.5 rounded-full font-body ${late ? 'bg-[#F9EBE6] text-[#C2674A]' : 'bg-[#F3EBE0] text-[#7A6455]'}`}>
            {elapsed}m
          </span>
        </div>

        {(order.customer_name || order.customer_phone) && (
          <div className="text-[11px] text-[#7A6455] flex items-center gap-2 font-body">
            {order.customer_name && <span className="flex items-center gap-1 font-medium text-[#3B2A1E]"><User className="w-3 h-3 text-[#A8947F]" />{order.customer_name}</span>}
            {order.customer_phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3 text-[#A8947F]" />{order.customer_phone}</span>}
          </div>
        )}

        <div className="border-t border-b border-[#E8DCCB] py-2 space-y-1.5 text-xs font-body">
          {order.items?.map((it) => (
            <div key={it.id} className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5 min-w-0">
                <span className="tabular-nums font-medium text-[#6B4A32] shrink-0">{it.quantity}x</span>
                <div className="truncate">
                  <span className="font-medium text-[#3B2A1E] truncate">{it.name_snapshot}</span>
                  {it.options_snapshot && it.options_snapshot.length > 0 && (
                    <div className="text-[10px] text-[#7A6455] truncate">{it.options_snapshot.map((o) => o.name).join(', ')}</div>
                  )}
                </div>
              </div>
              <span className="tabular-nums text-[#7A6455] shrink-0">{formatPKR(it.item_total)}</span>
            </div>
          ))}
        </div>

        {order.notes && (
          <p className="text-[11px] bg-[#F3EBE0] text-[#7A6455] p-2 rounded-lg border border-[#E8DCCB] italic font-body">&ldquo;{order.notes}&rdquo;</p>
        )}

        <div className="flex items-center justify-between text-xs font-body">
          <span className="text-[#7A6455] font-medium">Order Total:</span>
          <span className="text-sm font-semibold tabular-nums text-[#3B2A1E]">{formatPKR(order.total)}</span>
        </div>

        {/* Prep progress bar for preparing */}
        {order.status === 'preparing' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-[#7A6455] font-body">
              <span>Prep progress</span>
              <span className="tabular-nums">{prepPct}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-[#F3EBE0] overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${prepColor}`} style={{ width: `${prepPct}%` }} />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="pt-2 border-t border-[#E8DCCB] flex flex-wrap gap-2">
          {order.status === 'placed' && (role === 'admin' || role === 'waiter') && (
            <>
              <button onClick={() => handleStatusChange(order.id, 'accepted')} className="bb-press flex-1 py-2 px-3 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1 active:scale-[0.98] min-h-[38px] shadow-warm">
                <Check className="w-3.5 h-3.5 text-[#EADBC9]" /><span>Accept</span>
              </button>
              <button onClick={() => { setRejectingOrderId(order.id); setRejectionReason('Currently at maximum kitchen load'); }} className="bb-press py-2 px-3 rounded-full bg-[#F9EBE6] hover:bg-[#F3D7CE] text-[#C2674A] text-xs font-medium transition min-h-[38px]">
                Reject
              </button>
            </>
          )}
          {order.status === 'accepted' && (role === 'admin' || role === 'kitchen') && (
            <button onClick={() => handleStatusChange(order.id, 'preparing')} className="bb-press w-full py-2 px-3 rounded-full bg-[#B88319] hover:opacity-90 text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1.5 active:scale-[0.98] min-h-[38px] shadow-warm">
              <Flame className="w-3.5 h-3.5" /><span>Start Cooking</span>
            </button>
          )}
          {order.status === 'preparing' && (role === 'admin' || role === 'kitchen') && (
            <button onClick={() => handleStatusChange(order.id, 'ready')} className="bb-press w-full py-2 px-3 rounded-full bg-[#7A8B5C] hover:opacity-90 text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1.5 active:scale-[0.98] min-h-[38px] shadow-warm">
              <BellRing className="w-3.5 h-3.5" /><span>Mark Ready</span>
            </button>
          )}
          {order.status === 'ready' && (role === 'admin' || role === 'waiter') && (
            <button onClick={() => handleStatusChange(order.id, 'served')} className="bb-press w-full py-2 px-3 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1.5 active:scale-[0.98] min-h-[38px] shadow-warm">
              <Utensils className="w-3.5 h-3.5 text-[#EADBC9]" /><span>Dispatch</span>
            </button>
          )}
          {(order.status === 'served' || order.status === 'completed') && (
            <span className="w-full text-center py-2 text-xs font-medium text-[#7A8B5C] bg-[#EDF2E8] rounded-full border border-[#D5E2CC] font-body">✓ Delivered</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bb-board max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5 text-[#3B2A1E]">
      <style>{`
        .bb-board { background: radial-gradient(ellipse at top, rgba(245,222,179,0.35) 0%, transparent 60%); }
        .bb-breathe { animation: bb-breathe 6s ease-in-out infinite; }
        @keyframes bb-breathe { 0%,100% { transform: scale(1); opacity: .55; } 50% { transform: scale(1.08); opacity: .85; } }
        .bb-shimmer { animation: bb-shimmer 2s ease-out; border-color: #B98A5E !important; }
        @keyframes bb-shimmer { 0% { box-shadow: 0 0 0 0 rgba(185,138,94,.55); } 50% { box-shadow: 0 0 0 6px rgba(185,138,94,0); } 100% { box-shadow: 0 0 0 0 rgba(185,138,94,0); } }
        .bb-slidein { animation: bb-slidein .45s cubic-bezier(.2,.9,.3,1.2); }
        @keyframes bb-slidein { from { opacity:0; transform: translateY(12px) scale(.97); } to { opacity:1; transform: translateY(0) scale(1); } }
        .bb-press:active { transform: scale(.97); }
        .bb-pulse { animation: bb-pulse 1.6s ease-in-out infinite; }
        @keyframes bb-pulse { 0%,100% { opacity:1; } 50% { opacity:.4; } }
        .bb-card { transition: transform .2s ease, box-shadow .2s ease; }
      `}</style>

      {/* Service requests banner */}
      {activeRequests.length > 0 && (
        <div className="bg-[#FFFDF9] p-4 rounded-2xl shadow-warm border border-[#B98A5E] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F3EBE0] text-[#B98A5E] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-[#B98A5E] animate-bounce" />
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3B2A1E] font-body">{activeRequests.length} Active Hut Service Request{activeRequests.length > 1 ? 's' : ''}!</h3>
              <div className="flex flex-wrap gap-2 mt-1.5 font-body">
                {activeRequests.map((req) => (
                  <span key={req.id} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3EBE0] text-[#3B2A1E] text-xs font-medium border border-[#E8DCCB]">
                    <span>{req.table?.name || req.hut?.name || 'Hut'} · {req.request_type === 'call_waiter' ? 'Call Waiter' : req.request_type === 'request_bill' ? 'Bill Requested' : req.request_type}{req.status === 'in_progress' && ' (Assisting)'}</span>
                    {req.status === 'pending' && <button onClick={() => handleAcknowledgeRequest(req.id)} className="px-2.5 py-0.5 rounded-full bg-[#B98A5E] text-[#FFFDF9] hover:opacity-90 text-[10px] font-medium transition">Acknowledge</button>}
                    <button onClick={() => handleResolveRequest(req.id)} className="px-2.5 py-0.5 rounded-full bg-[#6B4A32] text-[#FFFDF9] hover:bg-[#5A3D29] text-[10px] font-medium transition">Done ✓</button>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <button onClick={fetchData} className="self-start md:self-auto px-3.5 py-1.5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] text-xs font-medium hover:bg-[#EADBC9] transition font-body">Refresh Now</button>
        </div>
      )}

      {/* Board header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl sm:text-2xl font-heading font-semibold text-[#3B2A1E] tracking-tight">LIVE ORDERS</h2>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDF2E8] text-[#5E7242] text-xs font-semibold border border-[#D5E2CC]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#7A8B5C] bb-pulse" />
            {kpis.live} ACTIVE
          </span>
          <span className="text-xs text-[#7A6455] font-body tabular-nums">{new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <span className="text-[10px] text-[#A8947F] font-body uppercase tracking-wider hidden sm:inline">Operations Hub</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={playOrderBellChime} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E8DCCB] text-xs font-medium text-[#3B2A1E] hover:bg-[#F3EBE0] transition shadow-2xs min-h-[34px]">
            <Volume2 className="w-3.5 h-3.5 text-[#B98A5E]" /><span>Sound Test</span>
          </button>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EBE0] text-[#7A6455] text-xs font-medium min-h-[34px]">
            <span className={`w-1.5 h-1.5 rounded-full ${syncing ? 'bg-[#B88319] bb-pulse' : 'bg-[#7A8B5C]'}`} />
            {syncing ? 'Syncing' : 'Live'}
          </span>
        </div>
      </div>

      {/* KPI strip */}
      <div className="relative rounded-2xl overflow-hidden">
        <div className="absolute inset-0 bb-breathe bg-[radial-gradient(ellipse_at_center,rgba(245,197,66,0.25)_0%,rgba(250,246,240,0)_70%)] pointer-events-none" />
        <div className="relative grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { key: 'all' as KpiFilter, label: 'Total Live', value: kpis.live, icon: <Package className="w-4 h-4 text-[#B98A5E]" />, cls: '' },
            { key: 'new' as KpiFilter, label: 'New Tickets', value: kpis.newTickets, icon: <Clock className="w-4 h-4 text-[#B88319]" />, cls: 'cursor-pointer' },
            { key: 'inkitchen' as KpiFilter, label: 'In Kitchen', value: kpis.inKitchen, icon: <Flame className="w-4 h-4 text-[#7A8B5C]" />, cls: 'cursor-pointer' },
            { key: 'ready' as KpiFilter, label: 'Ready for Pickup', value: kpis.ready, icon: <BellRing className="w-4 h-4 text-[#5E7242]" />, cls: 'cursor-pointer' },
            { key: 'all' as KpiFilter, label: 'Avg. Prep Time', value: `${kpis.avgPrep}m`, icon: <Timer className="w-4 h-4 text-[#6B4A32]" />, cls: '' },
            { key: 'delivered' as KpiFilter, label: 'Delivered Today', value: kpis.deliveredToday, icon: <Truck className="w-4 h-4 text-[#7A8B5C]" />, cls: 'cursor-pointer' },
          ].map((k, i) => (
            <button
              key={i}
              onClick={() => k.cls.includes('cursor') && setKpiFilter(k.key)}
              className={`bg-[#FFFDF9]/80 backdrop-blur-sm rounded-xl p-3 border shadow-2xs text-left transition-all min-h-[74px] ${kpiFilter === k.key && k.cls.includes('cursor') ? 'border-[#6B4A32] ring-1 ring-[#6B4A32]/30' : 'border-[#E8DCCB] hover:border-[#B98A5E]'}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#7A6455] font-body">{k.label}</span>
                {k.icon}
              </div>
              <div className="mt-1.5 text-xl font-heading font-semibold text-[#3B2A1E] tabular-nums">{k.value}</div>
              {k.label === 'New Tickets' && kpis.late > 0 && (
                <button onClick={(e) => { e.stopPropagation(); setKpiFilter('late'); }} className="mt-1 text-[10px] text-[#C2674A] font-semibold hover:underline">
                  {kpis.late} late
                </button>
              )}
            </button>
          ))}
        </div>
        {kpiFilter !== 'all' && (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[11px] text-[#7A6455] font-body">Filtering: <strong className="text-[#3B2A1E]">{kpiFilter}</strong></span>
            <button onClick={() => setKpiFilter('all')} className="text-[11px] text-[#6B4A32] hover:underline font-body">Clear</button>
          </div>
        )}
      </div>

      {/* Mobile tabs */}
      <div className="md:hidden space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {visibleColumns.map((col) => {
            const count = colOrders(col.status).length;
            const isActive = mobileActiveStatus === col.status;
            return (
              <button key={col.key} onClick={() => setMobileActiveStatus(col.status)} className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all min-h-[38px] ${isActive ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm' : 'bg-[#FFFDF9] text-[#7A6455] border border-[#E8DCCB] hover:text-[#3B2A1E]'}`}>
                <span>{col.title}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums font-semibold ${isActive ? 'bg-[#B98A5E] text-[#FFFDF9]' : 'bg-[#F3EBE0] text-[#7A6455]'}`}>{count}</span>
              </button>
            );
          })}
        </div>
        <div className="space-y-3">
          {colOrders(mobileActiveStatus).length === 0 ? (
            <div className="bg-[#FFFDF9] rounded-xl p-8 text-center text-xs text-[#7A6455] border border-[#E8DCCB] shadow-warm font-body">No orders currently in this state.</div>
          ) : colOrders(mobileActiveStatus).map((order) => <div key={order.id} className="bb-slidein">{renderOrderCard(order)}</div>)}
        </div>
      </div>

      {/* Desktop kanban */}
      <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
        {visibleColumns.map((col) => {
          const list = colOrders(col.status);
          return (
            <div key={col.key} className="bg-[#FFFDF9]/70 backdrop-blur-sm rounded-xl p-3.5 border border-[#E8DCCB] shadow-warm flex flex-col space-y-3 min-h-[500px]">
              <div className={`h-1 rounded-full bg-gradient-to-r ${col.accent} mb-1`} />
              <div className="flex items-center justify-between pb-2 border-b border-[#E8DCCB]">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold text-[#3B2A1E] font-heading">{col.title}</h3>
                </div>
                <span className="w-5 h-5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] tabular-nums font-medium text-xs flex items-center justify-center border border-[#E8DCCB]">{list.length}</span>
              </div>
              <div className="space-y-3 flex-1 overflow-y-auto">
                {list.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#A8947F] font-body">No orders in this state.</div>
                ) : list.map((order) => (
                  <div key={order.id} className="bb-slidein">{renderOrderCard(order)}</div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Delivered slim rail */}
        <div className={`bg-[#FFFDF9]/70 backdrop-blur-sm rounded-xl border border-[#E8DCCB] shadow-warm flex flex-col transition-all ${deliveredOpen ? 'col-span-1' : ''}`} style={{ minHeight: 500 }}>
          <div className={`h-1 rounded-full bg-gradient-to-r from-[#6B4A32] to-[#B98A5E] mb-1`} />
          <button onClick={() => setDeliveredOpen((o) => !o)} className="flex items-center justify-between p-3.5 border-b border-[#E8DCCB] w-full text-left">
            <div className="flex items-center gap-2">
              <Utensils className="w-3.5 h-3.5 text-[#6B4A32]" />
              <h3 className="text-xs font-semibold text-[#3B2A1E] font-heading">Delivered &amp; Dispatched</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] tabular-nums font-medium text-xs flex items-center justify-center border border-[#E8DCCB]">{deliveredOrders.length}</span>
              {deliveredOpen ? <ChevronDown className="w-3.5 h-3.5 text-[#7A6455]" /> : <ChevronRight className="w-3.5 h-3.5 text-[#7A6455]" />}
            </div>
          </button>
          {deliveredOpen && (
            <div className="p-3 space-y-3 flex-1 overflow-y-auto">
              {deliveredOrders.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#A8947F] font-body">No delivered orders.</div>
              ) : deliveredOrders.map((order) => (
                <div key={order.id} className="bb-slidein">{renderOrderCard(order)}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Reject modal */}
      {rejectingOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-[#FFFDF9] rounded-2xl p-6 shadow-warm-lg border border-[#E8DCCB] text-[#3B2A1E] space-y-4 font-body">
            <h3 className="text-base font-heading font-semibold text-[#C2674A]">Reject Incoming Order</h3>
            <p className="text-xs text-[#7A6455]">Please specify a reason so the customer can be notified on their live tracker.</p>
            <textarea value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="e.g. Selected item is sold out, or kitchen closed." className="w-full p-3 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] focus:outline-none focus:ring-2 focus:ring-[#C2674A] text-[#3B2A1E]" rows={3} />
            <div className="flex items-center gap-2">
              <button onClick={() => setRejectingOrderId(null)} className="bb-press flex-1 py-2.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[40px]">Go Back</button>
              <button onClick={handleConfirmReject} className="bb-press flex-1 py-2.5 rounded-full bg-[#C2674A] hover:opacity-90 text-[#FFFDF9] text-xs font-medium transition shadow-warm min-h-[40px]">Confirm Reject</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveOrdersBoard;
