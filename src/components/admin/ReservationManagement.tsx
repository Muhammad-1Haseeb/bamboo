import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Filter,
  Search,
  Home,
  LayoutGrid,
  Phone,
  Mail,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  getReservations,
  subscribeToReservations,
  updateReservationStatus,
  getHuts,
  getTables,
} from '../../lib/api';
import { Reservation, ReservationStatus, Hut, Table } from '../../types/database';

export const ReservationManagement: React.FC = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [huts, setHuts] = useState<Hut[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | ReservationStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected reservation for assignment/approval
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);
  const [assignedHutId, setAssignedHutId] = useState<string>('');
  const [assignedTableId, setAssignedTableId] = useState<string>('');
  const [adminNotes, setAdminNotes] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    loadData();
    const unsubscribe = subscribeToReservations((updated) => {
      setReservations(updated);
    });
    return () => unsubscribe();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [resData, hutsData, tablesData] = await Promise.all([
        getReservations(),
        getHuts(),
        getTables(),
      ]);
      setReservations(resData);
      setHuts(hutsData);
      setTables(tablesData);
    } catch (err) {
      console.error('Failed to load reservations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateStatus = async (
    reservationId: string,
    newStatus: ReservationStatus,
    hutId?: string,
    tableId?: string
  ) => {
    setIsUpdating(true);
    try {
      await updateReservationStatus(
        reservationId,
        newStatus,
        tableId || undefined,
        hutId || undefined,
        adminNotes || undefined
      );
      setSelectedRes(null);
      setAdminNotes('');
      setAssignedHutId('');
      setAssignedTableId('');
      const fresh = await getReservations();
      setReservations(fresh);
    } catch (err) {
      console.error('Error updating reservation:', err);
      alert(err instanceof Error ? err.message : 'Failed to update reservation.');
    } finally {
      setIsUpdating(false);
    }
  };

  const filteredReservations = reservations.filter((r) => {
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesSearch =
      r.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.customer_phone.includes(searchQuery) ||
      (r.special_requests && r.special_requests.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const counts = {
    pending: reservations.filter((r) => r.status === 'pending').length,
    confirmed: reservations.filter((r) => r.status === 'confirmed').length,
    seated: reservations.filter((r) => r.status === 'seated').length,
    total: reservations.length,
  };

  const getStatusBadge = (status: ReservationStatus) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#F3EBE0] text-[#B88319] border border-[#E8DCCB]">
            Pending
          </span>
        );
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#EDF2E8] text-[#7A8B5C] border border-[#D5E2CC]">
            Confirmed
          </span>
        );
      case 'seated':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#EADBC9] text-[#6B4A32] border border-[#E8DCCB]">
            Seated
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#F9EBE6] text-[#C2674A] border border-[#F1D0C7]">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold font-heading text-[#3B2A1E] flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-[#6B4A32]" />
            <span>Reservations &amp; Bookings</span>
          </h1>
          <p className="text-xs text-[#7A6455] font-body mt-0.5">
            Manage advance dining bookings for private bamboo huts and terrace dining tables
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isLoading}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-xs font-medium text-[#3B2A1E] transition self-start sm:self-auto min-h-[40px]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Stats Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#FFFDF9] p-4 rounded-2xl border border-[#E8DCCB] shadow-warm">
          <div className="text-[11px] font-medium text-[#7A6455]">Pending Approval</div>
          <div className="text-2xl font-bold font-heading text-[#B88319] mt-1 tabular-nums">
            {counts.pending}
          </div>
        </div>
        <div className="bg-[#FFFDF9] p-4 rounded-2xl border border-[#E8DCCB] shadow-warm">
          <div className="text-[11px] font-medium text-[#7A6455]">Confirmed Bookings</div>
          <div className="text-2xl font-bold font-heading text-[#7A8B5C] mt-1 tabular-nums">
            {counts.confirmed}
          </div>
        </div>
        <div className="bg-[#FFFDF9] p-4 rounded-2xl border border-[#E8DCCB] shadow-warm">
          <div className="text-[11px] font-medium text-[#7A6455]">Guests Seated</div>
          <div className="text-2xl font-bold font-heading text-[#6B4A32] mt-1 tabular-nums">
            {counts.seated}
          </div>
        </div>
        <div className="bg-[#FFFDF9] p-4 rounded-2xl border border-[#E8DCCB] shadow-warm">
          <div className="text-[11px] font-medium text-[#7A6455]">Total Reservations</div>
          <div className="text-2xl font-bold font-heading text-[#3B2A1E] mt-1 tabular-nums">
            {counts.total}
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#FFFDF9] p-4 rounded-2xl border border-[#E8DCCB] shadow-warm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'pending', 'confirmed', 'seated', 'cancelled'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition min-h-[34px] ${
                statusFilter === st
                  ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                  : 'bg-[#F3EBE0] text-[#7A6455] hover:bg-[#EADBC9]'
              }`}
            >
              {st} {st !== 'all' && `(${reservations.filter((r) => r.status === st).length})`}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, phone, notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
          />
        </div>
      </div>

      {/* Main Reservation List */}
      {isLoading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] p-12 text-center text-[#7A6455] space-y-2">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6B4A32]" />
          <p className="text-xs">Loading reservation bookings...</p>
        </div>
      ) : filteredReservations.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] p-12 text-center text-[#7A6455] space-y-3">
          <CalendarCheck className="w-10 h-10 mx-auto text-[#A8947F]" />
          <h3 className="text-sm font-semibold text-[#3B2A1E]">No Reservations Found</h3>
          <p className="text-xs max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'all'
              ? 'No bookings match your selected filter criteria.'
              : 'When guests reserve online from the storefront (/reserve), their requests will appear here in real time.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredReservations.map((res) => (
            <div
              key={res.id}
              className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5 flex flex-col justify-between space-y-4 hover:border-[#B98A5E]/60 transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-semibold text-sm text-[#3B2A1E]">
                      {res.customer_name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-[#7A6455] mt-0.5">
                      <Phone className="w-3.5 h-3.5 text-[#A8947F]" />
                      <a href={`tel:${res.customer_phone}`} className="hover:underline tabular-nums">
                        {res.customer_phone}
                      </a>
                    </div>
                  </div>
                  {getStatusBadge(res.status)}
                </div>

                <div className="bg-[#FAF6F0] rounded-xl p-3 border border-[#E8DCCB]/60 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-[#7A6455]">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#B98A5E]" />
                      <span>Party Size:</span>
                    </span>
                    <span className="font-semibold text-[#3B2A1E] tabular-nums">
                      {res.party_size} Guests
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[#7A6455]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#B98A5E]" />
                      <span>Date &amp; Time:</span>
                    </span>
                    <span className="font-semibold text-[#3B2A1E] tabular-nums">
                      {res.reservation_date} at {res.reservation_time}
                    </span>
                  </div>

                  {res.hut_id && (
                    <div className="flex items-center justify-between text-[#7A6455]">
                      <span className="flex items-center gap-1.5">
                        <Home className="w-3.5 h-3.5 text-[#7A8B5C]" />
                        <span>Assigned Hut:</span>
                      </span>
                      <span className="font-semibold text-[#7A8B5C]">
                        {huts.find((h) => h.id === res.hut_id)?.name || 'Hut'}
                      </span>
                    </div>
                  )}

                  {res.table_id && (
                    <div className="flex items-center justify-between text-[#7A6455]">
                      <span className="flex items-center gap-1.5">
                        <LayoutGrid className="w-3.5 h-3.5 text-[#B98A5E]" />
                        <span>Assigned Table:</span>
                      </span>
                      <span className="font-semibold text-[#B98A5E]">
                        {tables.find((t) => t.id === res.table_id)?.table_number || 'Table'}
                      </span>
                    </div>
                  )}
                </div>

                {res.special_requests && (
                  <div className="text-[11px] text-[#7A6455] bg-[#F3EBE0]/50 p-2.5 rounded-lg border border-[#E8DCCB]/40">
                    <span className="font-semibold text-[#3B2A1E]">Requests: </span>
                    {res.special_requests}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-[#E8DCCB]/60 flex items-center gap-2">
                {res.status === 'pending' && (
                  <>
                    <button
                      onClick={() => {
                        setSelectedRes(res);
                        setAssignedHutId(res.hut_id || '');
                        setAssignedTableId(res.table_id || '');
                      }}
                      className="flex-1 py-2 px-3 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium text-center shadow-warm transition min-h-[38px]"
                    >
                      Approve &amp; Assign
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(res.id, 'cancelled')}
                      className="py-2 px-3 rounded-full bg-[#F9EBE6] hover:bg-[#F1D0C7] text-[#C2674A] text-xs font-medium transition min-h-[38px]"
                    >
                      Reject
                    </button>
                  </>
                )}

                {res.status === 'confirmed' && (
                  <button
                    onClick={() => handleUpdateStatus(res.id, 'seated', res.hut_id || undefined, res.table_id || undefined)}
                    className="w-full py-2 px-3 rounded-full bg-[#7A8B5C] hover:bg-[#68774E] text-[#FFFDF9] text-xs font-medium text-center transition min-h-[38px]"
                  >
                    Mark Guests as Seated
                  </button>
                )}

                {res.status === 'seated' && (
                  <div className="w-full py-1.5 text-center text-xs text-[#7A8B5C] font-semibold">
                    ✓ Currently Dining
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approval & Table/Hut Assignment Modal */}
      {selectedRes && (
        <div className="fixed inset-0 z-50 bg-[#3B2A1E]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm-lg max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-heading font-semibold text-base text-[#3B2A1E]">
                  Confirm Reservation &amp; Assign Seating
                </h3>
                <p className="text-xs text-[#7A6455] mt-0.5">
                  Guest: {selectedRes.customer_name} ({selectedRes.party_size} guests)
                </p>
              </div>
              <button
                onClick={() => setSelectedRes(null)}
                className="text-[#A8947F] hover:text-[#3B2A1E] p-1 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs font-body">
              <div>
                <label className="block text-[#7A6455] font-medium mb-1">
                  Assign to Private Bamboo Hut
                </label>
                <select
                  value={assignedHutId}
                  onChange={(e) => {
                    setAssignedHutId(e.target.value);
                    if (e.target.value) setAssignedTableId('');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E]"
                >
                  <option value="">-- Choose Hut (Optional) --</option>
                  {huts.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.capacity} guests - {h.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#7A6455] font-medium mb-1">
                  Or Assign to Dining Table
                </label>
                <select
                  value={assignedTableId}
                  onChange={(e) => {
                    setAssignedTableId(e.target.value);
                    if (e.target.value) setAssignedHutId('');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E]"
                >
                  <option value="">-- Choose Table (Optional) --</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      Table #{t.table_number} ({t.capacity} guests - {t.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#7A6455] font-medium mb-1">
                  Captain / Internal Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. VIP guest, requested flower garland"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E]"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                disabled={isUpdating}
                onClick={() =>
                  handleUpdateStatus(selectedRes.id, 'confirmed', assignedHutId, assignedTableId)
                }
                className="flex-1 py-2.5 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition disabled:opacity-50 min-h-[42px]"
              >
                {isUpdating ? 'Confirming...' : 'Confirm & Notify'}
              </button>
              <button
                onClick={() => setSelectedRes(null)}
                className="py-2.5 px-4 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[42px]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
