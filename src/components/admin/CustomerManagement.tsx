import React, { useState, useEffect } from 'react';
import {
  UserCheck,
  Search,
  Download,
  Phone,
  Calendar,
  ShoppingBag,
  Award,
  Clock,
  ChevronRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { getOrders, getReservations } from '../../lib/api';
import { Order, Reservation } from '../../types/database';
import { formatPKR } from '../../utils/calculations';

interface CustomerSummary {
  phone: string;
  name: string;
  totalOrders: number;
  totalSpent: number;
  lastVisit: string;
  reservationsCount: number;
  orders: Order[];
}

export const CustomerManagement: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);

  const loadCustomerData = async () => {
    setIsLoading(true);
    try {
      const [orders, reservations] = await Promise.all([getOrders(), getReservations()]);

      const map = new Map<string, CustomerSummary>();

      // Aggregate from orders
      orders.forEach((o) => {
        const phone = o.customer_phone?.trim() || 'No Phone';
        const name = o.customer_name?.trim() || 'Guest Diner';
        const key = phone !== 'No Phone' ? phone : `guest-${name}`;

        if (!map.has(key)) {
          map.set(key, {
            phone,
            name,
            totalOrders: 0,
            totalSpent: 0,
            lastVisit: o.created_at,
            reservationsCount: 0,
            orders: [],
          });
        }

        const entry = map.get(key)!;
        entry.totalOrders += 1;
        entry.orders.push(o);
        // Only count revenue from paid / valid orders
        if (o.status !== 'cancelled' && o.status !== 'rejected') {
          entry.totalSpent += o.total || 0;
        }
        if (new Date(o.created_at) > new Date(entry.lastVisit)) {
          entry.lastVisit = o.created_at;
          if (name !== 'Guest Diner') entry.name = name;
        }
      });

      // Aggregate from reservations
      reservations.forEach((r) => {
        const phone = r.customer_phone?.trim() || 'No Phone';
        const name = r.customer_name?.trim() || 'Guest Booker';
        const key = phone !== 'No Phone' ? phone : `guest-${name}`;

        if (!map.has(key)) {
          map.set(key, {
            phone,
            name,
            totalOrders: 0,
            totalSpent: 0,
            lastVisit: r.reservation_date,
            reservationsCount: 1,
            orders: [],
          });
        } else {
          const entry = map.get(key)!;
          entry.reservationsCount += 1;
          if (entry.name === 'Guest Diner' && name !== 'Guest Booker') {
            entry.name = name;
          }
        }
      });

      const list = Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
      setCustomers(list);
    } catch (err) {
      console.error('Failed to load customer profiles:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomerData();
  }, []);

  const filteredCustomers = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery)
  );

  const exportCSV = () => {
    if (customers.length === 0) return;
    const headers = ['Customer Name', 'Phone Number', 'Total Orders', 'Total Spent (PKR)', 'Reservations', 'Last Visit'];
    const rows = customers.map((c) => [
      `"${c.name}"`,
      `"${c.phone}"`,
      c.totalOrders,
      c.totalSpent,
      c.reservationsCount,
      `"${new Date(c.lastVisit).toLocaleDateString()}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bamboo_bites_customers_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getCustomerBadge = (spent: number, visits: number) => {
    if (spent >= 15000 || visits >= 5) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FDF4DC] text-[#B88319] border border-[#F3E1B5]">
          <Award className="w-3 h-3 text-[#B88319]" />
          VIP Diner
        </span>
      );
    }
    if (visits > 1) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#EDF2E8] text-[#5E7242] border border-[#D5E2CC]">
          Frequent
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#F3EBE0] text-[#7A6455] border border-[#E8DCCB]">
        New Guest
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 text-[#3B2A1E]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-heading font-semibold text-[#3B2A1E] flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-[#6B4A32]" />
            <span>Customer Directory &amp; Spend Tracking</span>
          </h1>
          <p className="text-xs text-[#7A6455] font-body mt-0.5">
            Identify repeat diners, VIP patrons, phone contact records, and lifetime restaurant spend.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={loadCustomerData}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-xs font-medium text-[#3B2A1E] transition min-h-[38px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={exportCSV}
            disabled={customers.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[38px] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#EADBC9]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-[#FFFDF9] p-4 rounded-2xl border border-[#E8DCCB] shadow-warm flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by customer name or phone number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
          />
        </div>
        <span className="text-xs text-[#7A6455] hidden sm:inline whitespace-nowrap tabular-nums">
          {filteredCustomers.length} Guests Recorded
        </span>
      </div>

      {/* Customer Table / List */}
      {isLoading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] p-12 text-center text-[#7A6455] space-y-2">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6B4A32]" />
          <p className="text-xs">Compiling customer records...</p>
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] p-12 text-center text-[#7A6455] space-y-3">
          <UserCheck className="w-10 h-10 mx-auto text-[#A8947F]" />
          <h3 className="text-sm font-semibold text-[#3B2A1E]">No Customer Profiles Found</h3>
          <p className="text-xs max-w-sm mx-auto">
            {searchQuery
              ? 'No guest records matched your search query.'
              : 'As customers order food or reserve huts with their contact number, their profiles and spend history will automatically compile here.'}
          </p>
        </div>
      ) : (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-body">
              <thead className="bg-[#F3EBE0]/60 text-[#7A6455] uppercase font-semibold text-[10px] tracking-wider border-b border-[#E8DCCB]">
                <tr>
                  <th className="py-3 px-4">Guest Details</th>
                  <th className="py-3 px-4">Phone Number</th>
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4 text-center">Orders Placed</th>
                  <th className="py-3 px-4 text-center">Reservations</th>
                  <th className="py-3 px-4 text-right">Lifetime Spend</th>
                  <th className="py-3 px-4">Last Visit</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DCCB]/60 text-[#3B2A1E]">
                {filteredCustomers.map((cust, idx) => (
                  <tr
                    key={cust.phone + idx}
                    className="hover:bg-[#FAF6F0] transition cursor-pointer"
                    onClick={() => setSelectedCustomer(cust)}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#3B2A1E] font-heading">{cust.name}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#7A6455] tabular-nums">
                      {cust.phone}
                    </td>
                    <td className="py-3.5 px-4">
                      {getCustomerBadge(cust.totalSpent, cust.totalOrders)}
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold tabular-nums">
                      {cust.totalOrders}
                    </td>
                    <td className="py-3.5 px-4 text-center text-[#7A6455] tabular-nums">
                      {cust.reservationsCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#6B4A32] tabular-nums">
                      {formatPKR(cust.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-[#7A6455] tabular-nums">
                      {new Date(cust.lastVisit).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCustomer(cust);
                        }}
                        className="p-1.5 rounded-full hover:bg-[#F3EBE0] text-[#6B4A32]"
                        title="View Order History"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Drill-Down Customer History Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-[#3B2A1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm-lg max-w-lg w-full p-6 space-y-4 animate-fade-in max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-heading font-semibold text-lg text-[#3B2A1E]">
                  {selectedCustomer.name}
                </h3>
                <div className="flex items-center gap-2 text-xs text-[#7A6455] mt-0.5">
                  <Phone className="w-3.5 h-3.5 text-[#A8947F]" />
                  <span>{selectedCustomer.phone}</span>
                  <span>•</span>
                  {getCustomerBadge(selectedCustomer.totalSpent, selectedCustomer.totalOrders)}
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-[#A8947F] hover:text-[#3B2A1E] p-1 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-2 bg-[#FAF6F0] p-3 rounded-xl border border-[#E8DCCB] text-center text-xs">
              <div>
                <div className="text-[10px] text-[#7A6455]">Total Spend</div>
                <div className="font-bold text-[#6B4A32] mt-0.5 tabular-nums">
                  {formatPKR(selectedCustomer.totalSpent)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#7A6455]">Dining Visits</div>
                <div className="font-bold text-[#3B2A1E] mt-0.5 tabular-nums">
                  {selectedCustomer.totalOrders}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#7A6455]">Reservations</div>
                <div className="font-bold text-[#7A8B5C] mt-0.5 tabular-nums">
                  {selectedCustomer.reservationsCount}
                </div>
              </div>
            </div>

            {/* Orders History List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              <h4 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider">
                Order Activity
              </h4>
              {selectedCustomer.orders.length === 0 ? (
                <p className="text-xs text-[#7A6455] italic">No itemized orders placed yet.</p>
              ) : (
                selectedCustomer.orders.map((o) => (
                  <div
                    key={o.id}
                    className="bg-[#FAF6F0] p-3 rounded-xl border border-[#E8DCCB]/60 text-xs flex justify-between items-center"
                  >
                    <div>
                      <div className="font-semibold text-[#3B2A1E] font-mono">
                        Order #{o.order_number}
                      </div>
                      <div className="text-[11px] text-[#7A6455]">
                        {new Date(o.created_at).toLocaleString()} • Status:{' '}
                        <span className="capitalize font-medium">{o.status}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[#6B4A32] tabular-nums">
                        {formatPKR(o.total)}
                      </div>
                      <div className="text-[10px] text-[#7A8B5C]">
                        {o.is_paid ? 'Paid' : 'Unpaid'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-[#E8DCCB]">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="w-full py-2.5 px-4 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[40px]"
              >
                Close Customer Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
