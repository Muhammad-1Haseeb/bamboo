import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  LayoutGrid,
  Plus,
  QrCode,
  Printer,
  Edit2,
  Trash2,
  Users,
  Check,
  X,
  ExternalLink,
  Loader2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import {
  getTables,
  subscribeToTables,
  createTable,
  updateTable,
  deleteTable,
} from '../../lib/api';
import { Table, ResourceStatus } from '../../types/database';
import { useAuth } from '../../context/AuthContext';

export const TableManagement: React.FC = () => {
  const { role } = useAuth();
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // QR Modal
  const [activeQRTable, setActiveQRTable] = useState<Table | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Add/Edit Table Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<Partial<Table> | null>(null);

  const fetchTables = async () => {
    try {
      const data = await getTables();
      setTables(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
    const unsubscribe = subscribeToTables((updated) => {
      setTables(updated);
    });
    return () => unsubscribe();
  }, []);

  const handleStatusChange = async (tableId: string, newStatus: ResourceStatus) => {
    try {
      await updateTable(tableId, { status: newStatus });
      await fetchTables();
    } catch (e) {
      console.error(e);
      alert('Failed to update table status');
    }
  };

  const handleOpenQR = async (table: Table) => {
    setActiveQRTable(table);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const orderUrl = `${origin}/t/${table.code}`;
    try {
      const url = await QRCode.toDataURL(orderUrl, {
        width: 360,
        margin: 2,
        color: {
          dark: '#3B2A1E',
          light: '#FFFDF9',
        },
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error('Failed to generate QR', err);
    }
  };

  const handleSaveTable = async () => {
    if (!editingTable || !editingTable.table_number || !editingTable.code) {
      alert('Please fill Table Number and QR Code identifier.');
      return;
    }

    try {
      if (editingTable.id) {
        await updateTable(editingTable.id, editingTable);
      } else {
        await createTable({
          table_number: editingTable.table_number,
          name: editingTable.name || `Table ${editingTable.table_number}`,
          code: editingTable.code.toLowerCase().replace(/\s+/g, '-'),
          capacity: Number(editingTable.capacity) || 4,
          status: editingTable.status || 'available',
          is_active: editingTable.is_active ?? true,
        });
      }
      setIsEditModalOpen(false);
      setEditingTable(null);
      await fetchTables();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save table');
    }
  };

  const handleDeleteTable = async (id: string, tableNumber: string) => {
    if (confirm(`Are you sure you want to delete Table #${tableNumber}?`)) {
      try {
        await deleteTable(id);
        await fetchTables();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Failed to delete table');
      }
    }
  };

  const statusOptions: { value: ResourceStatus; label: string; bg: string }[] = [
    { value: 'available', label: 'Available (Free)', bg: 'bg-[#EDF2E8] text-[#5E7242] border-[#D5E2CC]' },
    { value: 'occupied_waiting', label: 'Occupied (Waiting)', bg: 'bg-[#F3EBE0] text-[#7A6455] border-[#E8DCCB]' },
    { value: 'occupied_ordered', label: 'Occupied (Ordered)', bg: 'bg-[#FDF4DC] text-[#B88319] border-[#F3E1B5]' },
    { value: 'occupied_preparing', label: 'Occupied (Cooking)', bg: 'bg-[#FDF4DC] text-[#B88319] border-[#F3E1B5]' },
    { value: 'occupied_served', label: 'Occupied (Served)', bg: 'bg-[#EADBC9] text-[#6B4A32] border-[#E8DCCB]' },
    { value: 'occupied_bill_pending', label: 'Bill Requested', bg: 'bg-[#F9EBE6] text-[#C2674A] border-[#F1D0C7]' },
    { value: 'payment_pending', label: 'Settling Payment', bg: 'bg-[#F9EBE6] text-[#C2674A] border-[#F1D0C7]' },
    { value: 'reserved', label: 'Reserved', bg: 'bg-[#F5EDE4] text-[#B98A5E] border-[#E8DCCB]' },
    { value: 'cleaning', label: 'Cleaning', bg: 'bg-[#F3EBE0] text-[#A8947F] border-[#E8DCCB]' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 text-[#3B2A1E]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-heading font-semibold text-[#3B2A1E] flex items-center gap-2">
            <LayoutGrid className="w-6 h-6 text-[#6B4A32]" />
            <span>Dining Table Operations</span>
          </h1>
          <p className="text-xs text-[#7A6455] font-body mt-0.5">
            Manage open terrace and garden dining tables, generate customer scan codes, and track dining lifecycle.
          </p>
        </div>

        {role === 'admin' && (
          <button
            onClick={() => {
              setEditingTable({
                table_number: `${tables.length + 1}`,
                code: `table-${tables.length + 1}`,
                capacity: 4,
                status: 'available',
                is_active: true,
              });
              setIsEditModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px] self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-[#EADBC9]" />
            <span>Add Dining Table</span>
          </button>
        )}
      </div>

      {/* Grid of Tables */}
      {isLoading ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] p-12 text-center text-[#7A6455] space-y-2">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6B4A32]" />
          <p className="text-xs">Loading dining tables...</p>
        </div>
      ) : tables.length === 0 ? (
        <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] p-12 text-center text-[#7A6455] space-y-3">
          <LayoutGrid className="w-10 h-10 mx-auto text-[#A8947F]" />
          <h3 className="text-sm font-semibold text-[#3B2A1E]">No Tables Created Yet</h3>
          <p className="text-xs max-w-sm mx-auto">
            Add tables for your open-air garden or terrace so customers can scan QR codes to place orders.
          </p>
          {role === 'admin' && (
            <button
              onClick={() => {
                setEditingTable({
                  table_number: '1',
                  code: 'table-1',
                  capacity: 4,
                  status: 'available',
                  is_active: true,
                });
                setIsEditModalOpen(true);
              }}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B4A32] text-[#FFFDF9] text-xs font-medium shadow-warm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Table #1</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {tables.map((table) => {
            const currentStatus = statusOptions.find((s) => s.value === table.status) || statusOptions[0];

            return (
              <div
                key={table.id}
                className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-5 flex flex-col justify-between space-y-4 hover:border-[#B98A5E]/60 transition"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#A8947F]">
                        Code: {table.code}
                      </span>
                      <h3 className="font-heading font-semibold text-lg text-[#3B2A1E]">
                        Table #{table.table_number}
                      </h3>
                    </div>

                    <span
                      className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${currentStatus.bg}`}
                    >
                      {currentStatus.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-3 text-xs text-[#7A6455]">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#B98A5E]" />
                      <span className="tabular-nums">{table.capacity} Persons</span>
                    </span>
                    <span className="text-[#E8DCCB]">•</span>
                    <span className="text-[11px] text-[#A8947F]">Terrace / Lawn</span>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#E8DCCB]/60">
                  {/* Status Switcher */}
                  <div>
                    <label className="block text-[10px] font-medium text-[#A8947F] uppercase tracking-wider mb-1">
                      Quick Status Update
                    </label>
                    <select
                      value={table.status}
                      onChange={(e) => handleStatusChange(table.id, e.target.value as ResourceStatus)}
                      className="w-full text-xs px-2.5 py-1.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-1 focus:ring-[#6B4A32]"
                    >
                      {statusOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      onClick={() => handleOpenQR(table)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[36px]"
                      title="View &amp; Print QR Standee"
                    >
                      <QrCode className="w-3.5 h-3.5 text-[#6B4A32]" />
                      <span>Print QR</span>
                    </button>

                    <a
                      href={`/t/${table.code}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-full bg-[#FAF6F0] hover:bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] transition border border-[#E8DCCB]"
                      title="Open Live Table Ordering Menu"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    {role === 'admin' && (
                      <>
                        <button
                          onClick={() => {
                            setEditingTable(table);
                            setIsEditModalOpen(true);
                          }}
                          className="p-2 rounded-full bg-[#FAF6F0] hover:bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] transition border border-[#E8DCCB]"
                          title="Edit Table Info"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTable(table.id, table.table_number)}
                          className="p-2 rounded-full bg-[#F9EBE6] hover:bg-[#F1D0C7] text-[#C2674A] transition border border-[#F1D0C7]"
                          title="Delete Table"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Table Modal */}
      {isEditModalOpen && editingTable && (
        <div className="fixed inset-0 z-50 bg-[#3B2A1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm-lg max-w-sm w-full p-6 space-y-4 animate-fade-in">
            <div className="flex justify-between items-center">
              <h3 className="font-heading font-semibold text-base text-[#3B2A1E]">
                {editingTable.id ? 'Edit Table' : 'Add New Table'}
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-[#A8947F] hover:text-[#3B2A1E] p-1 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs font-body">
              <div>
                <label className="block text-[#7A6455] font-medium mb-1">Table Number *</label>
                <input
                  type="text"
                  placeholder="e.g. 12 or T-04"
                  value={editingTable.table_number || ''}
                  onChange={(e) => setEditingTable({ ...editingTable, table_number: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E]"
                />
              </div>

              <div>
                <label className="block text-[#7A6455] font-medium mb-1">QR Code Slug *</label>
                <input
                  type="text"
                  placeholder="e.g. table-12"
                  value={editingTable.code || ''}
                  onChange={(e) => setEditingTable({ ...editingTable, code: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E]"
                />
                <span className="text-[10px] text-[#A8947F] mt-0.5 block">
                  Scan URL will be: /t/{editingTable.code || '...'}
                </span>
              </div>

              <div>
                <label className="block text-[#7A6455] font-medium mb-1">Guest Capacity</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={editingTable.capacity || 4}
                  onChange={(e) => setEditingTable({ ...editingTable, capacity: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E]"
                />
              </div>

              <div>
                <label className="block text-[#7A6455] font-medium mb-1">Initial Status</label>
                <select
                  value={editingTable.status || 'available'}
                  onChange={(e) => setEditingTable({ ...editingTable, status: e.target.value as ResourceStatus })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E]"
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={handleSaveTable}
                className="flex-1 py-2.5 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px]"
              >
                Save Table
              </button>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="py-2.5 px-4 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[40px]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR Code Standee Print Modal */}
      {activeQRTable && (
        <div className="fixed inset-0 z-50 bg-[#3B2A1E]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm-lg max-w-sm w-full p-6 text-center space-y-4 animate-fade-in">
            <div className="flex justify-between items-center">
              <h3 className="font-heading font-semibold text-sm text-[#3B2A1E]">
                Table #{activeQRTable.table_number} Standee
              </h3>
              <button
                onClick={() => setActiveQRTable(null)}
                className="text-[#A8947F] hover:text-[#3B2A1E] p-1 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Printable Frame */}
            <div
              id="printable-table-qr"
              className="bg-[#FAF6F0] p-6 rounded-2xl border-2 border-dashed border-[#B98A5E]/40 space-y-3"
            >
              <div className="flex items-center justify-center gap-1.5 text-[#6B4A32] font-heading font-bold text-base">
                <span>🎋</span>
                <span>Bamboo Bites</span>
              </div>
              <div className="text-xl font-heading font-bold text-[#3B2A1E]">
                Table #{activeQRTable.table_number}
              </div>
              <p className="text-[11px] text-[#7A6455]">
                Scan with any smartphone camera to view live menu &amp; place your order
              </p>

              {qrDataUrl && (
                <div className="bg-[#FFFDF9] p-3 rounded-xl inline-block shadow-sm border border-[#E8DCCB]">
                  <img src={qrDataUrl} alt="Table QR Code" className="w-48 h-48 mx-auto" />
                </div>
              )}

              <p className="text-[10px] text-[#A8947F] font-mono">
                /t/{activeQRTable.code}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium flex items-center justify-center gap-1.5 shadow-warm transition min-h-[40px]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Standee</span>
              </button>
              <button
                onClick={() => setActiveQRTable(null)}
                className="py-2.5 px-4 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[40px]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
