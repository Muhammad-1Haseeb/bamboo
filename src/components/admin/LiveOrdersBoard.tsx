import React, { useEffect, useState, useRef } from 'react';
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

export const LiveOrdersBoard: React.FC = () => {
  const { role } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Rejection modal
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const previousOrderCount = useRef<number>(0);

  const fetchData = async () => {
    try {
      const [allOrders, allRequests] = await Promise.all([
        getLiveOrders(),
        getServiceRequests(),
      ]);
      setOrders(allOrders);
      setRequests(allRequests);

      // If new order arrived, chime alert
      if (previousOrderCount.current > 0 && allOrders.length > previousOrderCount.current) {
        playOrderBellChime();
      }
      previousOrderCount.current = allOrders.length;
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    const unsubOrders = subscribeToOrders((newOrders) => {
      setOrders(newOrders);
      if (newOrders.length > previousOrderCount.current) {
        playOrderBellChime();
      }
      previousOrderCount.current = newOrders.length;
    });

    const unsubRequests = subscribeToServiceRequests((newReqs) => {
      setRequests(newReqs);
    });

    // Polling safety fallback for weak 4G or reconnection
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
      await advanceOrderStatus(
        rejectingOrderId,
        'rejected',
        rejectionReason.trim() || 'Kitchen at maximum capacity',
        role
      );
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

  // Filter pending or in-progress service requests
  const activeRequests = requests.filter((r) => r.status === 'pending' || r.status === 'in_progress');

  // Active tab on mobile view
  const [mobileActiveStatus, setMobileActiveStatus] = useState<OrderStatus>('placed');

  // Columns definition matching requested status colors
  const columns: { status: OrderStatus; title: string; titleUr?: string; icon: React.ReactNode; badgeClass: string }[] = [
    {
      status: 'placed',
      title: 'New Placed',
      icon: <Clock className="w-4 h-4 text-[#7A6455]" />,
      badgeClass: 'status-placed border border-[#E8DCCB]',
    },
    {
      status: 'accepted',
      title: 'Accepted',
      icon: <CheckCircle className="w-4 h-4 text-[#B98A5E]" />,
      badgeClass: 'status-accepted border border-[#E8DCCB]',
    },
    {
      status: 'preparing',
      title: 'Preparing',
      icon: <Flame className="w-4 h-4 text-[#B88319]" />,
      badgeClass: 'status-preparing border border-[#F3E1B5]',
    },
    {
      status: 'ready',
      title: 'Ready for Service',
      icon: <BellRing className="w-4 h-4 text-[#5E7242]" />,
      badgeClass: 'status-ready border border-[#D5E2CC]',
    },
    {
      status: 'served',
      title: 'Delivered',
      icon: <Utensils className="w-4 h-4 text-[#6B4A32]" />,
      badgeClass: 'status-served border border-[#E8DCCB]',
    },
  ];

  // If kitchen role, only show relevant cooking columns
  const visibleColumns =
    role === 'kitchen'
      ? columns.filter((c) => c.status === 'accepted' || c.status === 'preparing' || c.status === 'ready')
      : columns;

  const renderOrderCard = (order: Order) => {
    const elapsedMin = Math.round(
      (Date.now() - new Date(order.created_at).getTime()) / (1000 * 60)
    );
    const isVeryRecent = Date.now() - new Date(order.created_at).getTime() < 8000;

    return (
      <div
        key={order.id}
        className={`bg-[#FFFDF9] rounded-xl p-4 border border-[#E8DCCB] shadow-warm space-y-3 hover:border-[#B98A5E] transition-all ${
          isVeryRecent ? 'animate-new-order-highlight' : ''
        }`}
      >
        {/* Card Header: Order #, Table, Elapsed */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#6B4A32] tabular-nums font-body">
                #{order.order_number}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] font-medium text-xs font-body">
                {order.table?.table_number || order.hut?.hut_number || order.hut?.name || 'Hut'}
              </span>
            </div>
            <p className="text-xs font-medium text-[#7A6455] mt-0.5 font-body">
              {order.table?.name || order.hut?.name || 'Cabana'}
            </p>
          </div>
          <span
            className={`text-[11px] tabular-nums font-medium px-2 py-0.5 rounded-full font-body ${
              elapsedMin > 25
                ? 'bg-[#F9EBE6] text-[#C2674A]'
                : 'bg-[#F3EBE0] text-[#7A6455]'
            }`}
          >
            {elapsedMin}m ago
          </span>
        </div>

        {/* Customer Info if provided */}
        {(order.customer_name || order.customer_phone) && (
          <div className="text-[11px] text-[#7A6455] flex items-center gap-2 font-body">
            {order.customer_name && (
              <span className="flex items-center gap-1 font-medium text-[#3B2A1E]">
                <User className="w-3 h-3 text-[#A8947F]" />
                {order.customer_name}
              </span>
            )}
            {order.customer_phone && (
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-[#A8947F]" />
                {order.customer_phone}
              </span>
            )}
          </div>
        )}

        {/* Items summary */}
        <div className="border-t border-b border-[#E8DCCB] py-2 space-y-1.5 text-xs font-body">
          {order.items?.map((it) => (
            <div key={it.id} className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5 min-w-0">
                <span className="tabular-nums font-medium text-[#6B4A32] shrink-0">
                  {it.quantity}x
                </span>
                <div className="truncate">
                  <span className="font-medium text-[#3B2A1E] truncate">
                    {it.name_snapshot}
                  </span>
                  {it.options_snapshot && it.options_snapshot.length > 0 && (
                    <div className="text-[10px] text-[#7A6455] truncate">
                      {it.options_snapshot.map((o) => o.name).join(', ')}
                    </div>
                  )}
                </div>
              </div>
              <span className="tabular-nums text-[#7A6455] shrink-0">
                {formatPKR(it.item_total)}
              </span>
            </div>
          ))}
        </div>

        {/* Order Notes */}
        {order.notes && (
          <p className="text-[11px] bg-[#F3EBE0] text-[#7A6455] p-2 rounded-lg border border-[#E8DCCB] italic font-body">
            &ldquo;{order.notes}&rdquo;
          </p>
        )}

        {/* Total Amount */}
        <div className="flex items-center justify-between text-xs font-body">
          <span className="text-[#7A6455] font-medium">Order Total:</span>
          <span className="text-sm font-semibold tabular-nums text-[#3B2A1E]">
            {formatPKR(order.total)}
          </span>
        </div>

        {/* Status Advancement Actions (One clear primary action button) */}
        <div className="pt-2 border-t border-[#E8DCCB] flex flex-wrap gap-2">
          {order.status === 'placed' && (role === 'admin' || role === 'waiter') && (
            <>
              <button
                onClick={() => handleStatusChange(order.id, 'accepted')}
                className="flex-1 py-2 px-3 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1 active:scale-[0.98] min-h-[38px] shadow-warm"
              >
                <Check className="w-3.5 h-3.5 text-[#EADBC9]" />
                <span>Accept Order</span>
              </button>
              <button
                onClick={() => {
                  setRejectingOrderId(order.id);
                  setRejectionReason('Currently at maximum kitchen load');
                }}
                className="py-2 px-3 rounded-full bg-[#F9EBE6] hover:bg-[#F3D7CE] text-[#C2674A] text-xs font-medium transition min-h-[38px]"
              >
                Reject
              </button>
            </>
          )}

          {order.status === 'accepted' && (role === 'admin' || role === 'kitchen') && (
            <button
              onClick={() => handleStatusChange(order.id, 'preparing')}
              className="w-full py-2 px-3 rounded-full bg-[#B88319] hover:opacity-90 text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1.5 active:scale-[0.98] min-h-[38px] shadow-warm"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Start Cooking in Kitchen</span>
            </button>
          )}

          {order.status === 'preparing' && (role === 'admin' || role === 'kitchen') && (
            <button
              onClick={() => handleStatusChange(order.id, 'ready')}
              className="w-full py-2 px-3 rounded-full bg-[#7A8B5C] hover:opacity-90 text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1.5 active:scale-[0.98] min-h-[38px] shadow-warm"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Mark Food Ready</span>
            </button>
          )}

          {order.status === 'ready' && (role === 'admin' || role === 'waiter') && (
            <button
              onClick={() => handleStatusChange(order.id, 'served')}
              className="w-full py-2 px-3 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium transition flex items-center justify-center gap-1.5 active:scale-[0.98] min-h-[38px] shadow-warm"
            >
              <Utensils className="w-3.5 h-3.5 text-[#EADBC9]" />
              <span>Mark Delivered to Hut</span>
            </button>
          )}

          {order.status === 'served' && (
            <span className="w-full text-center py-2 text-xs font-medium text-[#7A8B5C] bg-[#EDF2E8] rounded-full border border-[#D5E2CC] font-body">
              ✓ Served at Hut
            </span>
          )}

          {['placed', 'accepted', 'preparing'].includes(order.status) &&
            role === 'admin' && (
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to cancel this order?')) {
                    handleStatusChange(order.id, 'cancelled', 'Cancelled by manager');
                  }
                }}
                className="w-full py-1 text-[11px] text-[#A8947F] hover:text-[#C2674A] transition font-body"
              >
                Cancel Order
              </button>
            )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5 text-[#3B2A1E]">
      {/* Top Banner & Active Service Requests */}
      {activeRequests.length > 0 && (
        <div className="bg-[#FFFDF9] p-4 rounded-2xl shadow-warm border border-[#B98A5E] flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#F3EBE0] text-[#B98A5E] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-[#B98A5E] animate-bounce" />
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3B2A1E] font-body">
                {activeRequests.length} Active Hut Service Request{activeRequests.length > 1 ? 's' : ''}!
              </h3>
              <div className="flex flex-wrap gap-2 mt-1.5 font-body">
                {activeRequests.map((req) => (
                  <span
                    key={req.id}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3EBE0] text-[#3B2A1E] text-xs font-medium border border-[#E8DCCB]"
                  >
                    <span>
                      {req.table?.name || req.hut?.name || 'Hut'} ·{' '}
                      {req.request_type === 'call_waiter'
                        ? 'Call Waiter'
                        : req.request_type === 'request_bill'
                        ? 'Bill Requested'
                        : req.request_type}
                      {req.status === 'in_progress' && ' (Assisting)'}
                    </span>
                    {req.status === 'pending' ? (
                      <button
                        onClick={() => handleAcknowledgeRequest(req.id)}
                        className="px-2.5 py-0.5 rounded-full bg-[#B98A5E] text-[#FFFDF9] hover:opacity-90 text-[10px] font-medium transition"
                      >
                        Acknowledge
                      </button>
                    ) : null}
                    <button
                      onClick={() => handleResolveRequest(req.id)}
                      className="px-2.5 py-0.5 rounded-full bg-[#6B4A32] text-[#FFFDF9] hover:bg-[#5A3D29] text-[10px] font-medium transition"
                    >
                      Done ✓
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={fetchData}
            className="self-start md:self-auto px-3.5 py-1.5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] text-xs font-medium hover:bg-[#EADBC9] transition font-body"
          >
            Refresh Now
          </button>
        </div>
      )}

      {/* Board Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-heading font-semibold text-[#3B2A1E]">
            Live Orders Board
          </h2>
          <p className="text-xs text-[#7A6455] font-body">
            Realtime orders synced with customer huts · Auto-refreshes on incoming orders
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E8DCCB] text-xs font-medium text-[#3B2A1E] hover:bg-[#F3EBE0] transition shadow-2xs min-h-[36px]"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#7A6455]" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Mobile Tabbed View (Phone view) */}
      <div className="md:hidden space-y-4">
        {/* Horizontal Status Tabs with counts */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {visibleColumns.map((col) => {
            const count = orders.filter((o) =>
              col.status === 'placed' ? (o.status === 'placed' || o.status === 'pending') : o.status === col.status
            ).length;
            const isActive = mobileActiveStatus === col.status;
            return (
              <button
                key={col.status}
                onClick={() => setMobileActiveStatus(col.status)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all min-h-[38px] ${
                  isActive
                    ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                    : 'bg-[#FFFDF9] text-[#7A6455] border border-[#E8DCCB] hover:text-[#3B2A1E]'
                }`}
              >
                <span>{col.title}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums font-semibold ${
                  isActive ? 'bg-[#B98A5E] text-[#FFFDF9]' : 'bg-[#F3EBE0] text-[#7A6455]'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Orders list for selected tab */}
        <div className="space-y-3">
          {orders.filter((o) =>
            mobileActiveStatus === 'placed' ? (o.status === 'placed' || o.status === 'pending') : o.status === mobileActiveStatus
          ).length === 0 ? (
            <div className="bg-[#FFFDF9] rounded-xl p-8 text-center text-xs text-[#7A6455] border border-[#E8DCCB] shadow-warm font-body">
              No orders currently in {visibleColumns.find((c) => c.status === mobileActiveStatus)?.title}.
            </div>
          ) : (
            orders
              .filter((o) =>
                mobileActiveStatus === 'placed' ? (o.status === 'placed' || o.status === 'pending') : o.status === mobileActiveStatus
              )
              .map((order) => renderOrderCard(order))
          )}
        </div>
      </div>

      {/* Laptop / Desktop Kanban Columns Grid */}
      <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-start">
        {visibleColumns.map((col) => {
          const colOrders = orders.filter((o) =>
            col.status === 'placed' ? (o.status === 'placed' || o.status === 'pending') : o.status === col.status
          );

          return (
            <div
              key={col.status}
              className="bg-[#FFFDF9] rounded-xl p-3.5 border border-[#E8DCCB] shadow-warm flex flex-col space-y-3 min-h-[500px]"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-2 border-b border-[#E8DCCB]">
                <div className="flex items-center gap-2">
                  {col.icon}
                  <h3 className="text-xs font-semibold text-[#3B2A1E] font-heading">{col.title}</h3>
                </div>
                <span className="w-5 h-5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] tabular-nums font-medium text-xs flex items-center justify-center border border-[#E8DCCB]">
                  {colOrders.length}
                </span>
              </div>

              {/* Column Cards */}
              <div className="space-y-3 flex-1 overflow-y-auto">
                {colOrders.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#A8947F] font-body">
                    No orders in this state.
                  </div>
                ) : (
                  colOrders.map((order) => renderOrderCard(order))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Reject Order Reason Modal */}
      {rejectingOrderId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FFFDF9] rounded-2xl p-6 shadow-warm-lg border border-[#E8DCCB] text-[#3B2A1E] space-y-4 font-body animate-sheet-slide-up">
            <h3 className="text-base font-heading font-semibold text-[#C2674A]">
              Reject Incoming Order
            </h3>
            <p className="text-xs text-[#7A6455]">
              Please specify a reason so the customer can be notified on their live tracker.
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Selected item is sold out, or kitchen closed."
              className="w-full p-3 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] focus:outline-none focus:ring-2 focus:ring-[#C2674A] text-[#3B2A1E]"
              rows={3}
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => setRejectingOrderId(null)}
                className="flex-1 py-2.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[40px]"
              >
                Go Back
              </button>
              <button
                onClick={handleConfirmReject}
                className="flex-1 py-2.5 rounded-full bg-[#C2674A] hover:opacity-90 text-[#FFFDF9] text-xs font-medium transition shadow-warm min-h-[40px]"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
