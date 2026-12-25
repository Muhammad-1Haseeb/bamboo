import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  UtensilsCrossed,
  Receipt,
  CalendarCheck,
  Users,
  BarChart3,
  Package,
  Table as TableIcon,
  Home,
  Bell,
  RefreshCw,
} from 'lucide-react';
import {
  getLiveOrders,
  getTables,
  getHuts,
  getReservations,
  getServiceRequests,
  getPayments,
  getProducts,
  getCategories,
  subscribeToOrders,
  subscribeToTables,
  subscribeToHuts,
  subscribeToServiceRequests,
  subscribeToReservations,
} from '../../lib/api';
import { Order, Table, Hut, Reservation, ServiceRequest, Payment, Product } from '../../types/database';
import { formatPKR } from '../../utils/calculations';

const today = () => new Date().toISOString().slice(0, 10);

export const AdminDashboard: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [huts, setHuts] = useState<Hut[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAll = async () => {
    try {
      const [o, t, h, r, sr, p, prod, cat] = await Promise.all([
        getLiveOrders(),
        getTables(),
        getHuts(),
        getReservations(),
        getServiceRequests(),
        getPayments(),
        getProducts(),
        getCategories(),
      ]);
      setOrders(o);
      setTables(t);
      setHuts(h);
      setReservations(r);
      setRequests(sr);
      setPayments(p);
      setProducts(prod);
      setCategories(cat);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const unsubs = [
      subscribeToOrders(setOrders),
      subscribeToTables(setTables),
      subscribeToHuts(setHuts),
      subscribeToServiceRequests(setRequests),
      subscribeToReservations(setReservations),
    ];
    const interval = setInterval(fetchAll, 15000);
    return () => {
      unsubs.forEach((u) => u());
      clearInterval(interval);
    };
  }, []);

  const todaysOrders = orders.filter((o) => o.created_at.slice(0, 10) === today());
  const statusCount = (s: string) => todaysOrders.filter((o) => o.status === s).length;
  const pendingPayments = payments.filter((p) => p.status === 'pending_verification' || p.status === 'pending');
  const verifiedPayments = payments.filter((p) => p.status === 'completed');
  const todayRevenue = payments
    .filter((p) => p.status === 'completed' && p.created_at.slice(0, 10) === today())
    .reduce((a, p) => a + p.amount, 0);
  const outstandingBills = orders.filter((o) => !o.is_paid && o.status !== 'cancelled' && o.status !== 'rejected').length;

  const tableStatus = (s: string) => tables.filter((t) => t.status === s).length;
  const hutStatus = (s: string) => huts.filter((h) => h.status === s).length;

  const newReservations = reservations.filter((r) => r.status === 'pending').length;
  const upcomingReservations = reservations.filter((r) => r.status === 'approved' || r.status === 'confirmed').length;

  const pendingOrders = todaysOrders.filter((o) => o.status === 'placed' || o.status === 'pending').length;
  const activeRequests = requests.filter((r) => r.status === 'pending' || r.status === 'in_progress');

  const Card = ({ title, value, sub, to, icon }: { title: string; value: string | number; sub?: string; to?: string; icon: React.ReactNode }) => {
    const content = (
      <div className="bg-[#FFFDF9] rounded-xl border border-[#E8DCCB] shadow-warm p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#7A6455]">{title}</span>
          <span className="text-[#A8947F]">{icon}</span>
        </div>
        <div className="text-2xl font-heading font-semibold text-[#3B2A1E] tabular-nums">{value}</div>
        {sub && <div className="text-[11px] text-[#7A6455]">{sub}</div>}
      </div>
    );
    return to ? <Link to={to}>{content}</Link> : content;
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center text-[#7A6455] text-sm">Loading dashboard…</div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-heading font-semibold text-[#3B2A1E]">Operations Dashboard</h1>
        <button onClick={fetchAll} className="p-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455]">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-[#6B4A32] text-[#FFFDF9] rounded-xl p-4 flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider opacity-80">Pending Orders</div>
          <div className="text-3xl font-heading font-semibold tabular-nums">{pendingOrders}</div>
        </div>
        <Bell className="w-8 h-8 opacity-80" />
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#3B2A1E]">Today's Operations</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card title="Total Orders Today" value={todaysOrders.length} to="/admin/orders" icon={<ClipboardList className="w-4 h-4" />} />
          <Card title="New (Placed)" value={statusCount('placed') + statusCount('pending')} icon={<ClipboardList className="w-4 h-4" />} />
          <Card title="Accepted" value={statusCount('accepted')} icon={<ClipboardList className="w-4 h-4" />} />
          <Card title="Preparing" value={statusCount('preparing')} icon={<UtensilsCrossed className="w-4 h-4" />} />
          <Card title="Ready" value={statusCount('ready')} icon={<UtensilsCrossed className="w-4 h-4" />} />
          <Card title="Served" value={statusCount('served')} icon={<UtensilsCrossed className="w-4 h-4" />} />
          <Card title="Completed" value={statusCount('completed')} icon={<Receipt className="w-4 h-4" />} />
          <Card title="Cancelled" value={statusCount('cancelled')} icon={<Receipt className="w-4 h-4" />} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#3B2A1E]">Revenue & Payments</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card title="Today's Revenue" value={formatPKR(todayRevenue)} icon={<BarChart3 className="w-4 h-4" />} />
          <Card title="Pending Payments" value={pendingPayments.length} icon={<Receipt className="w-4 h-4" />} />
          <Card title="Verified Payments" value={verifiedPayments.length} icon={<Receipt className="w-4 h-4" />} />
          <Card title="Outstanding Bills" value={outstandingBills} to="/admin/bills" icon={<Receipt className="w-4 h-4" />} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#3B2A1E]">Restaurant Occupancy</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card title="Total Tables" value={tables.length} to="/admin/tables" icon={<TableIcon className="w-4 h-4" />} />
          <Card title="Available Tables" value={tableStatus('available')} icon={<TableIcon className="w-4 h-4" />} />
          <Card title="Occupied Tables" value={tables.length - tableStatus('available') - tableStatus('reserved')} icon={<TableIcon className="w-4 h-4" />} />
          <Card title="Reserved Tables" value={tableStatus('reserved')} icon={<TableIcon className="w-4 h-4" />} />
          <Card title="Total Huts" value={huts.length} to="/admin/huts" icon={<Home className="w-4 h-4" />} />
          <Card title="Available Huts" value={hutStatus('available')} icon={<Home className="w-4 h-4" />} />
          <Card title="Occupied Huts" value={huts.length - hutStatus('available') - hutStatus('reserved')} icon={<Home className="w-4 h-4" />} />
          <Card title="Reserved Huts" value={hutStatus('reserved')} icon={<Home className="w-4 h-4" />} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#3B2A1E]">Reservations</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card title="New Requests" value={newReservations} to="/admin/reservations" icon={<CalendarCheck className="w-4 h-4" />} />
          <Card title="Pending Approvals" value={newReservations} icon={<CalendarCheck className="w-4 h-4" />} />
          <Card title="Accepted" value={upcomingReservations} icon={<CalendarCheck className="w-4 h-4" />} />
          <Card title="Rejected" value={reservations.filter((r) => r.status === 'rejected').length} icon={<CalendarCheck className="w-4 h-4" />} />
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#3B2A1E]">Live Activity</h2>
        <div className="bg-[#FFFDF9] rounded-xl border border-[#E8DCCB] shadow-warm divide-y divide-[#E8DCCB]">
          {activeRequests.slice(0, 5).map((r) => (
            <div key={r.id} className="p-3 text-xs flex items-center justify-between">
              <span className="text-[#3B2A1E] font-medium">{r.request_type === 'call_waiter' ? 'Waiter requested' : 'Bill requested'}</span>
              <span className="text-[#7A6455]">{r.table?.table_number || r.hut?.hut_number || r.hut?.name}</span>
            </div>
          ))}
          {orders.slice(0, 5).map((o) => (
            <div key={o.id} className="p-3 text-xs flex items-center justify-between">
              <span className="text-[#3B2A1E] font-medium">Order #{o.order_number} {o.status}</span>
              <span className="text-[#7A6455]">{o.table?.table_number || o.hut?.hut_number || o.hut?.name}</span>
            </div>
          ))}
          {activeRequests.length === 0 && orders.length === 0 && (
            <div className="p-4 text-xs text-[#7A6455] text-center">No recent activity.</div>
          )}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#3B2A1E]">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link to="/admin/menu" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">Add Product</Link>
          <Link to="/admin/menu" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">Create Category</Link>
          <Link to="/admin/tables" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">Create Table</Link>
          <Link to="/admin/huts" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">Create Hut</Link>
          <Link to="/admin/orders" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">View Orders</Link>
          <Link to="/admin/reservations" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">View Reservations</Link>
          <Link to="/admin/bills" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">Manage Payments</Link>
          <Link to="/admin" className="bg-[#F3EBE0] hover:bg-[#EADBC9] rounded-xl p-3 text-xs font-medium text-[#3B2A1E] text-center">Dashboard</Link>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-[#3B2A1E]">Catalog</h2>
        <div className="grid grid-cols-2 gap-3">
          <Card title="Products" value={products.length} to="/admin/menu" icon={<Package className="w-4 h-4" />} />
          <Card title="Categories" value={categories.length} to="/admin/menu" icon={<Package className="w-4 h-4" />} />
        </div>
      </section>
    </div>
  );
};
