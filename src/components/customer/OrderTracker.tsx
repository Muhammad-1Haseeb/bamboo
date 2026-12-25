import React, { useEffect, useState, useCallback } from 'react';
import { saveLastOrderToken } from './TrackOrder';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  CheckCircle,
  Flame,
  BellRing,
  Utensils,
  XCircle,
  PlusCircle,
  Bell,
  Receipt,
  ArrowLeft,
  Loader2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { getOrderByToken, subscribeToOrderById } from '../../lib/api';
import { Order, OrderStatus } from '../../types/database';
import { formatPKR } from '../../utils/calculations';
import { getStatusConfig } from '../../utils/statusRules';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { CallWaiterModal } from './CallWaiterModal';

export const OrderTracker: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { setExistingOrderId } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Call waiter modal
  const [isWaiterModalOpen, setIsWaiterModalOpen] = useState(false);
  const [waiterModalType, setWaiterModalType] = useState<'call_waiter' | 'request_bill'>('call_waiter');

  const fetchOrder = useCallback(async () => {
    if (!token) return;
    try {
      const data = await getOrderByToken(token);
      if (!data || !data.order) {
        setError('Order could not be located. Please check the tracking link or ask your waiter.');
      } else {
        const fullOrder: Order = {
          ...data.order,
          table: data.table || data.hut,
          items: data.items,
          events: data.events,
        };
        setOrder(fullOrder);
        setError(null);
        try {
          saveLastOrderToken(token!, fullOrder.order_number);
        } catch {
          // ignore
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch order');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchOrder();

    // Polling fallback so status updates arrive even on weak mobile internet
    // or when realtime is blocked by RLS.
    const interval = setInterval(() => {
      fetchOrder();
    }, 6000);

    // Realtime subscription for this specific order (does not depend on the
    // staff-only getLiveOrders query).
    let unsubRealtime = () => {};
    if (order?.id) {
      unsubRealtime = subscribeToOrderById(order.id, fetchOrder);
    }

    return () => {
      clearInterval(interval);
      unsubRealtime();
    };
  }, [fetchOrder, order?.id]);

  const handleAddMoreItems = () => {
    if (!order || !order.table) return;
    setExistingOrderId(order.id);
    navigate(`/t/${order.table.code}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-[#7A6455]">
        <Loader2 className="w-8 h-8 animate-spin text-[#6B4A32] mb-3" />
        <p className="text-xs font-medium font-body">{t('Connecting to kitchen realtime tracker...')}</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#FFFDF9] rounded-2xl p-8 text-center shadow-warm border border-[#E8DCCB] space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#F9EBE6] text-[#C2674A] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-semibold font-heading text-[#3B2A1E]">
            {t('Order Not Found')}
          </h2>
          <p className="text-xs text-[#7A6455] font-body leading-relaxed">
            {error || 'Invalid or expired tracking token. Please check your link or ask your waiter captain.'}
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center w-full py-3 px-4 rounded-full bg-[#6B4A32] text-[#FFFDF9] font-medium text-xs shadow-warm hover:bg-[#5A3D29] transition min-h-[44px]"
          >
            {t('Return to Dining Menu')}
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = getStatusConfig(order.status);
  const isTerminalFailure = order.status === 'rejected' || order.status === 'cancelled';
  const canAddMoreItems = ['placed', 'accepted', 'preparing'].includes(order.status);

  // Friendly headline mapping
  const getHeadline = (status: OrderStatus) => {
    switch (status) {
      case 'placed':
        return t('Your order has reached our kitchen');
      case 'accepted':
        return t('Order confirmed by restaurant captain');
      case 'preparing':
        return t('Your food is being prepared fresh');
      case 'ready':
        return t('Your feast is ready for serving');
      case 'served':
        return t('Delivered to your hut · Enjoy!');
      case 'rejected':
        return t('Order could not be accepted');
      case 'cancelled':
        return t('Order was cancelled');
      default:
        return t('Live Order Tracker');
    }
  };

  // Status Stepper steps
  const steps: { status: OrderStatus; label: string; icon: React.ReactNode }[] = [
    { status: 'placed', label: 'Placed', icon: <Clock className="w-4 h-4" /> },
    { status: 'accepted', label: 'Accepted', icon: <CheckCircle className="w-4 h-4" /> },
    { status: 'preparing', label: 'Preparing', icon: <Flame className="w-4 h-4" /> },
    { status: 'ready', label: 'Ready', icon: <BellRing className="w-4 h-4" /> },
    { status: 'served', label: 'Served', icon: <Utensils className="w-4 h-4" /> },
  ];

  const currentStepIdx = steps.findIndex((s) => s.status === order.status);
  const progressPercent = currentStepIdx >= 0 ? Math.min(100, Math.max(0, (currentStepIdx / (steps.length - 1)) * 100)) : 0;

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-24 text-[#3B2A1E]">
      {/* Top Header */}
      <div className="bg-[#FFFDF9] border-b border-[#E8DCCB] py-5 px-4 sm:px-6 shadow-2xs">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {order.table && (
              <Link
                to={`/t/${order.table.code}`}
                className="w-9 h-9 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center transition-colors"
                aria-label="Back to menu"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
            )}
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-[#7A6455]">
                <span>Order #{order.order_number}</span>
                <span aria-hidden="true" className="text-[#A8947F]">·</span>
                <span>{order.table?.name || 'Hut Dining'}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-heading font-semibold text-[#3B2A1E] mt-0.5">
                {getHeadline(order.status)}
              </h1>
            </div>
          </div>

          <button
            onClick={fetchOrder}
            className="p-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] hover:text-[#3B2A1E] transition-colors"
            title="Refresh status"
            aria-label="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Tracking key card - make the ID obvious so customers can find it later */}
        <div className="bg-[#FFFDF9] rounded-2xl p-4 sm:p-5 border border-[#E8DCCB] shadow-warm space-y-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6455]">
                {t('Your Order Tracking Key')}
              </p>
              <p className="text-xs text-[#7A6455] font-body mt-1 leading-relaxed">
                {t('Save this key or the link below. You can use it anytime on the Track Order page to reopen this tracker.')}
              </p>
            </div>
            <span className="text-xs tabular-nums text-[#7A6455] font-body shrink-0">
              Order #{order.order_number}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-[#FAF6F0] border border-[#E8DCCB] rounded-xl px-3 py-2.5">
            <code className="flex-1 min-w-0 text-[11px] sm:text-xs font-mono text-[#3B2A1E] break-all select-all">
              {order.order_token}
            </code>
            <button
              onClick={() => {
                const key = order.order_token;
                if (!key) return;
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(key).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  });
                }
              }}
              className="shrink-0 px-3 py-1.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-[11px] font-medium shadow-warm transition min-h-[32px]"
            >
              {copied ? 'Copied!' : 'Copy key'}
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                const url = `${window.location.origin}/order/${order.order_token}`;
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(url).then(() => {
                    setLinkCopied(true);
                    setTimeout(() => setLinkCopied(false), 1500);
                  });
                }
              }}
              className="flex-1 min-w-[140px] py-2 px-3 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-[11px] font-medium transition min-h-[36px] flex items-center justify-center gap-1.5"
            >
              {linkCopied ? 'Link copied!' : 'Copy tracking link'}
            </button>
            <button
              onClick={() => {
                const url = `${window.location.origin}/order/${order.order_token}`;
                const text = `Track my Bamboo Bites order #${order.order_number}: ${url}`;
                const wa = `https://wa.me/?text=${encodeURIComponent(text)}`;
                if (navigator.share) {
                  navigator
                    .share({ title: `Order #${order.order_number}`, text, url })
                    .catch(() => window.open(wa, '_blank'));
                } else {
                  window.open(wa, '_blank');
                }
              }}
              className="flex-1 min-w-[140px] py-2 px-3 rounded-full bg-[#25D366] hover:bg-[#1ebe5a] text-white text-[11px] font-medium transition min-h-[36px] flex items-center justify-center gap-1.5"
            >
              Share / WhatsApp
            </button>
            <Link
              to="/track"
              className="flex-1 min-w-[140px] py-2 px-3 rounded-full bg-[#FFFDF9] hover:bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] border border-[#E8DCCB] text-[11px] font-medium transition min-h-[36px] flex items-center justify-center gap-1.5"
            >
              Open Track Order page
            </Link>
          </div>
        </div>
        {/* Status Stepper Card */}
        <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-7 border border-[#E8DCCB] shadow-warm space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusConfig.badgeClass}`}>
                {t(statusConfig.label, statusConfig.labelUr)}
              </span>
              <p className="text-xs sm:text-sm text-[#7A6455] mt-2 font-body">
                {statusConfig.description}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-[#A8947F] tabular-nums font-body">
                {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {/* Stepper Bar with Animated Connecting Progress Line */}
          {!isTerminalFailure ? (
            <div className="pt-3 pb-1">
              <div className="relative">
                {/* Background Connecting Line */}
                <div className="absolute top-4 sm:top-5 left-4 right-4 h-1 bg-[#F3EBE0] rounded-full -z-0" />
                {/* Active Progress Fill */}
                <div
                  className="absolute top-4 sm:top-5 left-4 h-1 bg-[#7A8B5C] rounded-full transition-all duration-500 ease-out -z-0"
                  style={{ width: `calc(${progressPercent}% * 0.88)` }}
                />

                <div className="grid grid-cols-5 gap-1 sm:gap-2 relative z-10">
                  {steps.map((st, idx) => {
                    const isCurrent = order.status === st.status;
                    const isPassed = statusConfig.stepIndex >= idx + 1;

                    return (
                      <div key={st.status} className="flex flex-col items-center text-center">
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs transition-all shadow-xs ${
                            isCurrent
                              ? 'bg-[#6B4A32] text-[#FFFDF9] ring-4 ring-[#EADBC9] animate-gentle-pulse scale-105'
                              : isPassed
                              ? 'bg-[#7A8B5C] text-[#FFFDF9]'
                              : 'bg-[#FFFDF9] text-[#A8947F] border border-[#E8DCCB]'
                          }`}
                        >
                          {st.icon}
                        </div>
                        <span
                          className={`text-[11px] sm:text-xs mt-2 font-body ${
                            isCurrent
                              ? 'text-[#6B4A32] font-semibold'
                              : isPassed
                              ? 'text-[#3B2A1E] font-medium'
                              : 'text-[#A8947F]'
                          }`}
                        >
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-[#F9EBE6] border border-[#F0D0C7] flex items-start gap-3 text-[#C2674A]">
              <XCircle className="w-5 h-5 text-[#C2674A] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold font-heading">
                  {order.status === 'rejected' ? 'Order Rejected by Restaurant' : 'Order Cancelled'}
                </h4>
                {order.rejection_reason && (
                  <p className="text-xs text-[#C2674A] mt-1 font-body">
                    Reason: &ldquo;{order.rejection_reason}&rdquo;
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Action buttons: Call Waiter, Request Bill, Add More Items */}
          <div className="pt-4 border-t border-[#E8DCCB] flex flex-wrap gap-2.5">
            <button
              onClick={() => {
                setWaiterModalType('call_waiter');
                setIsWaiterModalOpen(true);
              }}
              className="flex-1 min-w-[130px] py-2.5 px-4 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] font-medium text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98] min-h-[44px]"
            >
              <Bell className="w-3.5 h-3.5 text-[#B98A5E]" />
              <span className="font-body">{t('Call Waiter')}</span>
            </button>

            <button
              onClick={() => {
                setWaiterModalType('request_bill');
                setIsWaiterModalOpen(true);
              }}
              className="flex-1 min-w-[130px] py-2.5 px-4 rounded-full bg-[#FFFDF9] hover:bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] border border-[#E8DCCB] font-medium text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98] min-h-[44px]"
            >
              <Receipt className="w-3.5 h-3.5 text-[#A8947F]" />
              <span className="font-body">{t('Request Bill')}</span>
            </button>

            {canAddMoreItems && (
              <button
                onClick={handleAddMoreItems}
                className="flex-1 min-w-[150px] py-2.5 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-xs flex items-center justify-center gap-1.5 shadow-warm transition active:scale-[0.98] min-h-[44px]"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#EADBC9]" />
                <span className="font-body">{t('Add More Items')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Itemized Order Details Card */}
        <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-7 border border-[#E8DCCB] shadow-warm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E8DCCB]">
            <h3 className="text-base font-heading font-semibold text-[#3B2A1E]">
              {t('Itemized Bill & Order Summary')}
            </h3>
            <span className="text-xs tabular-nums text-[#7A6455] font-body">
              {order.items?.length || 0} items
            </span>
          </div>

          {/* Items list */}
          <div className="divide-y divide-[#E8DCCB]">
            {order.items?.map((item) => (
              <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-[#F3EBE0] text-[#3B2A1E] tabular-nums font-medium text-xs flex items-center justify-center">
                      {item.quantity}x
                    </span>
                    <span className="text-sm font-semibold font-body text-[#3B2A1E]">{item.name_snapshot}</span>
                  </div>

                  {item.options_snapshot && item.options_snapshot.length > 0 && (
                    <div className="text-[11px] text-[#7A6455] pl-7 space-y-0.5 font-body">
                      {item.options_snapshot.map((opt, i) => (
                        <div key={i}>
                          &bull; {opt.group_name}: {opt.name}{' '}
                          {opt.price_delta > 0 && `(+${formatPKR(opt.price_delta)})`}
                        </div>
                      ))}
                    </div>
                  )}

                  {item.notes && (
                    <p className="text-[11px] italic text-[#7A6455] pl-7 font-body">
                      Note: &ldquo;{item.notes}&rdquo;
                    </p>
                  )}
                </div>

                <div className="text-right tabular-nums font-semibold text-sm text-[#3B2A1E] shrink-0 font-body">
                  {formatPKR(item.item_total)}
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Totals Breakdown */}
          <div className="pt-4 border-t border-[#E8DCCB] space-y-2 text-xs font-body">
            <div className="flex items-center justify-between text-[#7A6455]">
              <span>{t('Food & Beverage Subtotal')}</span>
              <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(order.subtotal)}</span>
            </div>
            {(order.tax_amount > 0 || order.tax_rate > 0) && (
              <div className="flex items-center justify-between text-[#7A6455]">
                <span>
                  {t('Govt Sales Tax')} ({order.tax_rate}%)
                </span>
                <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(order.tax_amount)}</span>
              </div>
            )}
            {(order.service_charge_amount > 0 || order.service_charge_rate > 0) && (
              <div className="flex items-center justify-between text-[#7A6455]">
                <span>
                  {t('Hut Service Charge')} ({order.service_charge_rate}%)
                </span>
                <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(order.service_charge_amount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-base sm:text-lg font-heading font-semibold text-[#3B2A1E] pt-2 border-t border-[#E8DCCB]">
              <span>{t('Grand Total Payable')}</span>
              <span className="tabular-nums text-[#6B4A32] font-semibold">{formatPKR(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Live Timeline Audit Events */}
        {order.events && order.events.length > 0 && (
          <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-7 border border-[#E8DCCB] shadow-warm space-y-3 font-body">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#7A6455]">
              {t('Kitchen & Service Event Audit')}
            </h4>
            <div className="relative pl-6 space-y-4 border-l border-[#E8DCCB] ml-2">
              {order.events.map((ev) => (
                <div key={ev.id} className="relative">
                  <div className="absolute -left-[29px] top-1 w-2.5 h-2.5 rounded-full bg-[#6B4A32] ring-4 ring-[#FFFDF9]" />
                  <div className="text-xs font-medium text-[#3B2A1E] capitalize">
                    {ev.new_status} ·{' '}
                    <span className="font-normal text-[#7A6455]">
                      by {ev.actor_role} ({new Date(ev.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                    </span>
                  </div>
                  {ev.reason && (
                    <p className="text-[11px] text-[#7A6455] mt-0.5">{ev.reason}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Call Waiter Modal */}
      {order.table && isWaiterModalOpen && (
        <CallWaiterModal
          currentHut={order.table}
          isOpen={isWaiterModalOpen}
          onClose={() => setIsWaiterModalOpen(false)}
          orderId={order.id}
          initialType={waiterModalType}
        />
      )}
    </div>
  );
};
