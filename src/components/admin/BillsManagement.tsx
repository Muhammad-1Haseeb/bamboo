import React, { useEffect, useState } from 'react';
import {
  Receipt,
  Printer,
  CheckCircle2,
  Clock,
  CreditCard,
  Banknote,
  Smartphone,
  Search,
  Filter,
  X,
} from 'lucide-react';
import { getLiveOrders, recordPayment, getPayments } from '../../lib/api';
import { Order, Payment, PaymentMethod } from '../../types/database';
import { formatPKR } from '../../utils/calculations';

export const BillsManagement: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = async () => {
    try {
      const [allOrders, allPayments] = await Promise.all([getLiveOrders(), getPayments()]);
      setOrders(allOrders);
      setPayments(allPayments);
      if (allOrders.length > 0 && !selectedOrder) {
        setSelectedOrder(allOrders[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRecordPayment = async () => {
    if (!selectedOrder) return;
    try {
      await recordPayment({
        orderId: selectedOrder.id,
        amount: selectedOrder.total,
        paymentMethod,
        notes: paymentNotes.trim() || undefined,
      });
      setIsPayModalOpen(false);
      setPaymentNotes('');
      await fetchData();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to record payment');
    }
  };

  const isOrderPaid = (orderId: string) => {
    return payments.some((p) => p.order_id === orderId && p.status === 'completed');
  };

  const filteredOrders = orders.filter((o) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = o.order_number.toString().includes(q);
      const matchHut = o.table?.name?.toLowerCase().includes(q) || false;
      const matchCust = o.customer_name?.toLowerCase().includes(q) || false;
      return matchNum || matchHut || matchCust;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-6 text-[#3B2A1E]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-heading font-semibold text-[#3B2A1E]">
            Billing &amp; Payment Settlements
          </h2>
          <p className="text-xs text-[#7A6455] font-body">
            Generate itemized printed bills, apply provincial tax, and settle payments.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72 font-body">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A8947F]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Hut or Order #..."
            className="w-full pl-10 pr-4 py-2.5 text-xs rounded-full border border-[#E8DCCB] bg-[#FFFDF9] text-[#3B2A1E] placeholder:text-[#A8947F] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
          />
        </div>
      </div>

      {/* Two Column Layout: Orders List (Left) & Active Bill View (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start font-body">
        {/* Left Column: Orders List */}
        <div className="lg:col-span-5 bg-[#FFFDF9] rounded-xl border border-[#E8DCCB] shadow-warm overflow-hidden">
          <div className="p-4 border-b border-[#E8DCCB] flex items-center justify-between bg-[#FAF6F0]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3B2A1E]">
              Recent Table Orders ({filteredOrders.length})
            </h3>
          </div>

          <div className="divide-y divide-[#E8DCCB] max-h-[600px] overflow-y-auto">
            {filteredOrders.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#7A6455]">
                No orders match your search.
              </div>
            ) : (
              filteredOrders.map((ord) => {
                const isPaid = isOrderPaid(ord.id);
                const isSelected = selectedOrder?.id === ord.id;

                return (
                  <button
                    key={ord.id}
                    onClick={() => setSelectedOrder(ord)}
                    className={`w-full text-left p-4 transition-all flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#F3EBE0] border-l-4 border-l-[#6B4A32]'
                        : 'hover:bg-[#FAF6F0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums font-semibold text-sm text-[#6B4A32]">
                          #{ord.order_number}
                        </span>
                        <span className="font-medium text-xs text-[#3B2A1E]">
                          {ord.table?.table_number || ord.hut?.hut_number || 'Hut'}
                        </span>
                      </div>
                      <p className="text-xs text-[#7A6455] mt-0.5 truncate">{ord.table?.name || ord.hut?.name}</p>
                      <div className="text-[11px] text-[#A8947F] mt-1 tabular-nums">
                        {new Date(ord.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{' '}
                        · {ord.items?.length || 0} items
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-sm font-semibold tabular-nums text-[#3B2A1E] block">
                        {formatPKR(ord.total)}
                      </span>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold mt-1 ${
                          isPaid
                            ? 'bg-[#EDF2E8] text-[#5E7242] border border-[#D5E2CC]'
                            : 'bg-[#FDF4DC] text-[#B88319] border border-[#F3E1B5]'
                        }`}
                      >
                        {isPaid ? 'PAID' : 'UNPAID'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Printable Bill View */}
        <div className="lg:col-span-7">
          {selectedOrder ? (
            <div className="bg-[#FFFDF9] rounded-xl p-6 sm:p-7 border border-[#E8DCCB] shadow-warm space-y-6">
              {/* Actions Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#E8DCCB] no-print">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#B98A5E]" />
                  <span className="text-sm font-heading font-semibold text-[#3B2A1E]">
                    Receipt for Order #{selectedOrder.order_number}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-xs font-medium text-[#3B2A1E] transition min-h-[38px]"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#7A6455]" />
                    <span>Print Bill</span>
                  </button>

                  {!isOrderPaid(selectedOrder.id) ? (
                    <button
                      onClick={() => setIsPayModalOpen(true)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[38px]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#EADBC9]" />
                      <span>Settle &amp; Mark Paid</span>
                    </button>
                  ) : (
                    <span className="px-3.5 py-1.5 rounded-full bg-[#EDF2E8] text-[#5E7242] border border-[#D5E2CC] text-xs font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5E7242]" />
                      <span>Payment Completed</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Printable Receipt Layout (Paper-colored card) */}
              <div className="p-6 bg-[#FAF6F0] rounded-xl border border-[#E8DCCB] space-y-5 print:p-0 print:border-none print:bg-white text-[#3B2A1E]">
                {/* Header Restaurant Brand */}
                <div className="text-center space-y-1 pb-4 border-b border-[#E8DCCB]">
                  <h1 className="text-xl font-heading font-semibold text-[#3B2A1E]">
                    Bamboo Bites
                  </h1>
                  <p className="text-xs text-[#7A6455]">
                    Open-Air Bamboo Cabana Dining · Lahore, Pakistan
                  </p>
                  <p className="text-[11px] text-[#A8947F]">
                    NTN / PRA Sales Tax Registered
                  </p>
                </div>

                {/* Bill Metadata */}
                <div className="grid grid-cols-2 text-xs gap-2 pb-3 border-b border-[#E8DCCB]">
                  <div>
                    <span className="text-[#7A6455] block">Table / Hut:</span>
                    <span className="font-semibold text-[#3B2A1E]">
                      {selectedOrder.table?.name || selectedOrder.hut?.name || 'Unassigned'} ({selectedOrder.table?.table_number || selectedOrder.hut?.hut_number || '-'})
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#7A6455] block">Bill Invoice #:</span>
                    <span className="tabular-nums font-semibold text-[#3B2A1E]">
                      INV-{selectedOrder.order_number}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#7A6455] block">Customer:</span>
                    <span className="font-medium text-[#3B2A1E]">
                      {selectedOrder.customer_name || 'Walk-in Guest'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#7A6455] block">Date &amp; Time:</span>
                    <span className="tabular-nums text-[#7A6455]">
                      {new Date(selectedOrder.created_at).toLocaleString('en-PK', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </div>

                {/* Itemized Table */}
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E8DCCB] text-[#7A6455] font-medium text-left">
                      <th className="py-2">Item Description</th>
                      <th className="py-2 text-center">Qty</th>
                      <th className="py-2 text-right">Rate</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8DCCB]/60">
                    {selectedOrder.items?.map((item) => (
                      <tr key={item.id} className="py-2">
                        <td className="py-2 pr-2">
                          <span className="font-semibold text-[#3B2A1E] block">
                            {item.name_snapshot}
                          </span>
                          {item.options_snapshot && item.options_snapshot.length > 0 && (
                            <span className="text-[10px] text-[#7A6455] block">
                              {item.options_snapshot.map((o) => o.name).join(', ')}
                            </span>
                          )}
                        </td>
                        <td className="py-2 text-center tabular-nums font-medium">
                          {item.quantity}
                        </td>
                        <td className="py-2 text-right tabular-nums text-[#7A6455]">
                          {formatPKR(item.unit_price_snapshot)}
                        </td>
                        <td className="py-2 text-right tabular-nums font-semibold text-[#3B2A1E]">
                          {formatPKR(item.item_total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Subtotal & Taxes */}
                <div className="pt-3 border-t border-[#E8DCCB] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[#7A6455]">
                    <span>Food Subtotal:</span>
                    <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(selectedOrder.subtotal)}</span>
                  </div>
                  {(selectedOrder.tax_amount > 0 || (selectedOrder.tax_rate || 0) > 0) && (
                    <div className="flex items-center justify-between text-[#7A6455]">
                      <span>Punjab Sales Tax ({selectedOrder.tax_rate || 0}%):</span>
                      <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(selectedOrder.tax_amount || 0)}</span>
                    </div>
                  )}
                  {(selectedOrder.service_charge_amount > 0 || (selectedOrder.service_charge_rate || 0) > 0) && (
                    <div className="flex items-center justify-between text-[#7A6455]">
                      <span>Hut Service Charge ({selectedOrder.service_charge_rate || 0}%):</span>
                      <span className="tabular-nums font-medium text-[#3B2A1E]">
                        {formatPKR(selectedOrder.service_charge_amount || 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-base font-heading font-semibold text-[#3B2A1E] pt-2 border-t border-[#E8DCCB]">
                    <span>Total Amount Payable:</span>
                    <span className="tabular-nums text-[#6B4A32] font-semibold">
                      {formatPKR(selectedOrder.total)}
                    </span>
                  </div>
                </div>

                {/* Footer notes */}
                <div className="text-center text-[10px] text-[#A8947F] pt-4 border-t border-dashed border-[#E8DCCB]">
                  Thank you for dining at Bamboo Bites! Open-air flavors under the stars.
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#FFFDF9] rounded-xl p-12 text-center border border-[#E8DCCB] text-[#7A6455]">
              Select an order to view its itemized bill.
            </div>
          )}
        </div>
      </div>

      {/* Settle Payment Modal */}
      {isPayModalOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-4 animate-sheet-slide-up font-body">
            <div className="flex items-center justify-between pb-2 border-b border-[#E8DCCB]">
              <h3 className="text-base font-heading font-semibold text-[#3B2A1E]">
                Settle Order #{selectedOrder.order_number}
              </h3>
              <button
                onClick={() => setIsPayModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 bg-[#FAF6F0] rounded-xl border border-[#E8DCCB] text-center">
              <span className="text-xs text-[#7A6455] font-medium block">Total Due:</span>
              <span className="text-2xl font-semibold tabular-nums text-[#6B4A32]">
                {formatPKR(selectedOrder.total)}
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#7A6455] block uppercase tracking-wider">
                Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'cash', label: 'Cash', icon: <Banknote className="w-4 h-4 text-[#7A8B5C]" /> },
                  { id: 'card', label: 'Card / POS', icon: <CreditCard className="w-4 h-4 text-[#B98A5E]" /> },
                  { id: 'easypaisa_jazzcash', label: 'JazzCash / EasyPaisa', icon: <Smartphone className="w-4 h-4 text-[#D9A441]" /> },
                  { id: 'other', label: 'Other', icon: <Receipt className="w-4 h-4 text-[#A8947F]" /> },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as PaymentMethod)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium transition ${
                      paymentMethod === m.id
                        ? 'border-[#6B4A32] bg-[#EADBC9]/40 text-[#3B2A1E] font-semibold shadow-2xs'
                        : 'border-[#E8DCCB] bg-[#FFFDF9] text-[#7A6455] hover:bg-[#F3EBE0]'
                    }`}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[#7A6455] block mb-1">
                Settlement Notes (Optional)
              </label>
              <input
                type="text"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="e.g. Received 5,000 PKR, returned change"
                className="w-full p-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] placeholder:text-[#A8947F] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => setIsPayModalOpen(false)}
                className="flex-1 py-2.5 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] text-xs font-medium transition min-h-[40px]"
              >
                Cancel
              </button>
              <button
                onClick={handleRecordPayment}
                className="flex-1 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px]"
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

