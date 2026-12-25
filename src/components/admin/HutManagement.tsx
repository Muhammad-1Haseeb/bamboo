import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Plus,
  QrCode,
  Printer,
  Edit2,
  Trash2,
  MapPin,
  Users,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';
import { getHuts, updateHutStatus, createHut, updateHut, deleteHut } from '../../lib/api';
import { HutTable, HutStatus } from '../../types/database';
import { useAuth } from '../../context/AuthContext';

export const HutManagement: React.FC = () => {
  const { role } = useAuth();
  const [huts, setHuts] = useState<HutTable[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // QR Modal
  const [activeQRHut, setActiveQRHut] = useState<HutTable | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Add/Edit Hut Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingHut, setEditingHut] = useState<Partial<HutTable> | null>(null);

  const fetchHuts = async () => {
    try {
      const data = await getHuts();
      setHuts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHuts();
  }, []);

  const handleStatusChange = async (hutId: string, newStatus: HutStatus) => {
    try {
      await updateHut(hutId, { status: newStatus });
      await fetchHuts();
    } catch (e) {
      console.error(e);
      alert(e instanceof Error ? e.message : 'Failed to update hut status');
    }
  };

  const handleOpenQR = async (hut: HutTable) => {
    setActiveQRHut(hut);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const orderUrl = `${origin}/t/${hut.code}`;
    try {
      const url = await QRCode.toDataURL(orderUrl, {
        width: 360,
        margin: 2,
        color: {
          dark: '#0F382A',
          light: '#FFFFFF',
        },
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error('Failed to generate QR', err);
    }
  };

  const handleSaveHut = async () => {
    if (!editingHut || !editingHut.hut_number || !editingHut.name || !editingHut.code) {
      alert('Please fill all required hut fields.');
      return;
    }

    try {
      if (editingHut.id) {
        await updateHut(editingHut.id, editingHut);
      } else {
        await createHut({
          hut_number: editingHut.hut_number || `Hut ${huts.length + 1}`,
          name: editingHut.name,
          code: editingHut.code.toLowerCase().replace(/\s+/g, '-'),
          capacity: Number(editingHut.capacity) || 6,
          status: (editingHut.status as HutStatus) || 'available',
          location_note: editingHut.location_note || 'Garden Lawn',
        });
      }
      setIsEditModalOpen(false);
      setEditingHut(null);
      await fetchHuts();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save hut');
    }
  };

  const handleDeleteHut = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}?`)) {
      try {
        await deleteHut(id);
        await fetchHuts();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Failed to delete hut');
      }
    }
  };

  const statusOptions: { value: HutStatus; label: string; bg: string }[] = [
    { value: 'available', label: 'Available (Free)', bg: 'bg-[#EDF2E8] text-[#5E7242] border-[#D5E2CC]' },
    { value: 'occupied_waiting', label: 'Occupied (Waiting)', bg: 'bg-[#F3EBE0] text-[#7A6455] border-[#E8DCCB]' },
    { value: 'occupied_ordered', label: 'Occupied (Ordered)', bg: 'bg-[#FDF4DC] text-[#B88319] border-[#F3E1B5]' },
    { value: 'occupied_served', label: 'Occupied (Served)', bg: 'bg-[#EADBC9] text-[#6B4A32] border-[#E8DCCB]' },
    { value: 'reserved', label: 'Reserved', bg: 'bg-[#F5EDE4] text-[#B98A5E] border-[#E8DCCB]' },
    { value: 'cleaning', label: 'Cleaning', bg: 'bg-[#F3EBE0] text-[#A8947F] border-[#E8DCCB]' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-6 text-[#3B2A1E]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-heading font-semibold text-[#3B2A1E]">
            Hut &amp; Cabana Management
          </h2>
          <p className="text-xs text-[#7A6455] font-body">
            Generate printable QR codes, monitor live occupancy, and manage dining gazebos.
          </p>
        </div>

        {role === 'admin' && (
          <button
            onClick={() => {
              setEditingHut({
                hut_number: `Hut ${huts.length + 1}`,
                name: '',
                code: `hut-${huts.length + 1}`,
                capacity: 6,
                status: 'available',
                location_note: 'Garden Lawn',
              });
              setIsEditModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px]"
          >
            <Plus className="w-4 h-4 text-[#EADBC9]" />
            <span>Add New Hut</span>
          </button>
        )}
      </div>

      {/* Huts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {huts.map((hut) => {
          return (
            <div
              key={hut.id}
              className="bg-[#FFFDF9] rounded-xl p-5 border border-[#E8DCCB] shadow-warm hover:shadow-warm-lg transition space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-medium text-[#7A6455] uppercase tracking-wider font-body">
                      {hut.hut_number || hut.table_number}
                    </span>
                    <h3 className="text-base font-heading font-semibold text-[#3B2A1E]">
                      {hut.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenQR(hut)}
                      className="p-1.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] transition"
                      title="View & Print QR Code"
                    >
                      <QrCode className="w-4 h-4 text-[#B98A5E]" />
                    </button>
                    {role === 'admin' && (
                      <>
                        <button
                          onClick={() => {
                            setEditingHut(hut);
                            setIsEditModalOpen(true);
                          }}
                          className="p-1.5 rounded-full hover:bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] transition"
                          title="Edit Hut"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteHut(hut.id, hut.name)}
                          className="p-1.5 rounded-full hover:bg-[#F9EBE6] text-[#A8947F] hover:text-[#C2674A] transition"
                          title="Delete Hut"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-1 text-xs text-[#7A6455] font-body">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#A8947F] shrink-0" />
                    <span className="truncate">{hut.location_note || 'Garden Lawn'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#A8947F] shrink-0" />
                    <span>Seats {hut.capacity} guests</span>
                  </div>
                </div>

                {/* Status Selector */}
                <div className="space-y-1 pt-1 font-body">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-[#A8947F]">
                    Live Occupancy Status
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {statusOptions.map((st) => {
                      const isActive = hut.status === st.value;
                      return (
                        <button
                          key={st.value}
                          onClick={() => handleStatusChange(hut.id, st.value)}
                          className={`py-1.5 px-2 rounded-full text-xs font-medium border transition ${
                            isActive
                              ? `${st.bg} font-semibold shadow-2xs`
                              : 'border-[#E8DCCB] bg-[#FFFDF9] text-[#7A6455] hover:bg-[#F3EBE0]'
                          }`}
                        >
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Quick Action */}
              <div className="pt-3 border-t border-[#E8DCCB] flex items-center justify-between font-body">
                <span className="text-[11px] text-[#A8947F]">
                  /{hut.code}
                </span>
                <button
                  onClick={() => handleOpenQR(hut)}
                  className="flex items-center gap-1.5 text-xs font-medium text-[#6B4A32] hover:underline"
                >
                  <span>QR Code</span>
                  <ExternalLink className="w-3 h-3 text-[#B98A5E]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* QR Code Standee Print Modal */}
      {activeQRHut && qrDataUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-5 animate-sheet-slide-up">
            <div className="flex items-center justify-between pb-2 border-b border-[#E8DCCB]">
              <h3 className="text-base font-heading font-semibold text-[#3B2A1E]">
                Table QR Standee
              </h3>
              <button
                onClick={() => {
                  setActiveQRHut(null);
                  setQrDataUrl('');
                }}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable Standee Preview */}
            <div
              id="printable-qr-standee"
              className="bg-[#FAF6F0] border border-[#E8DCCB] rounded-2xl p-6 text-center space-y-4"
            >
              <div className="flex items-center justify-center gap-2">
                <span className="text-2xl">🎋</span>
                <span className="font-heading font-semibold text-xl text-[#3B2A1E]">
                  Bamboo Bites
                </span>
              </div>
              <p className="text-xs font-body text-[#7A6455]">
                Open-Air Hut Dining · Scan to Order
              </p>

              <div className="bg-[#FFFDF9] p-4 rounded-xl shadow-warm inline-block mx-auto border border-[#E8DCCB]">
                <img
                  src={qrDataUrl}
                  alt={`QR for ${activeQRHut.name}`}
                  className="w-44 h-44 mx-auto"
                />
              </div>

              <div>
                <div className="text-base font-heading font-semibold text-[#3B2A1E]">
                  {activeQRHut.name}
                </div>
                <div className="text-xs font-medium text-[#B98A5E] mt-0.5 font-body">
                  {activeQRHut.hut_number || activeQRHut.table_number} · {activeQRHut.location_note}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2.5 font-body">
              <button
                onClick={() => window.print()}
                className="flex-1 py-3 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium flex items-center justify-center gap-2 shadow-warm transition min-h-[44px]"
              >
                <Printer className="w-4 h-4 text-[#EADBC9]" />
                <span>Print Standee</span>
              </button>
              <a
                href={qrDataUrl}
                download={`BambooBites-${activeQRHut.code}-QR.png`}
                className="px-4 py-3 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition text-center min-h-[44px] flex items-center justify-center"
              >
                Save PNG
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Hut Modal */}
      {isEditModalOpen && editingHut && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFDF9] rounded-2xl shadow-warm-lg p-6 text-[#3B2A1E] border border-[#E8DCCB] space-y-4 animate-sheet-slide-up font-body">
            <div className="flex items-center justify-between pb-2 border-b border-[#E8DCCB]">
              <h3 className="text-base font-heading font-semibold text-[#3B2A1E]">
                {editingHut.id ? 'Edit Dining Hut' : 'Create New Dining Hut'}
              </h3>
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingHut(null);
                }}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-[#7A6455] block mb-1">
                  Table Label (e.g. Hut 9)
                </label>
                <input
                  type="text"
                  value={editingHut.hut_number || ''}
                  onChange={(e) => setEditingHut({ ...editingHut, hut_number: e.target.value })}
                  className="w-full p-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] text-[#3B2A1E]"
                  placeholder="Hut 9"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#7A6455] block mb-1">
                  Hut Name (e.g. Pine Pavilion)
                </label>
                <input
                  type="text"
                  value={editingHut.name || ''}
                  onChange={(e) => setEditingHut({ ...editingHut, name: e.target.value })}
                  className="w-full p-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] text-[#3B2A1E]"
                  placeholder="Enter value"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#7A6455] block mb-1">
                    QR Slug Code
                  </label>
                  <input
                    type="text"
                    value={editingHut.code || ''}
                    onChange={(e) => setEditingHut({ ...editingHut, code: e.target.value })}
                    className="w-full p-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] text-[#3B2A1E]"
                    placeholder="hut-9"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#7A6455] block mb-1">
                    Seating Capacity
                  </label>
                  <input
                    type="number"
                    value={editingHut.capacity || 6}
                    onChange={(e) => setEditingHut({ ...editingHut, capacity: Number(e.target.value) })}
                    className="w-full p-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] text-[#3B2A1E]"
                    min={1}
                    max={40}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#7A6455] block mb-1">
                  Location Note
                </label>
                <input
                  type="text"
                  value={editingHut.location_note || ''}
                  onChange={(e) => setEditingHut({ ...editingHut, location_note: e.target.value })}
                  className="w-full p-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] text-[#3B2A1E]"
                  placeholder="Garden North Lawn"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  setIsEditModalOpen(false);
                  setEditingHut(null);
                }}
                className="flex-1 py-2.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium transition min-h-[40px]"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveHut}
                className="flex-1 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium transition shadow-warm min-h-[40px]"
              >
                Save Hut
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
