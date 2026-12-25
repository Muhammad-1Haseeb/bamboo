import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, MapPin, QrCode, ArrowRight, RefreshCw, CheckCircle2, Clock } from 'lucide-react';
import { getHuts, getTables, subscribeToHuts, subscribeToTables } from '../../lib/api';
import { Hut, Table, HutTable, HutStatus, TableStatus } from '../../types/database';
import { useLanguage } from '../../context/LanguageContext';

export const HutAvailability: React.FC = () => {
  const { t } = useLanguage();
  const [huts, setHuts] = useState<HutTable[]>([]);
  const [filter, setFilter] = useState<'all' | HutStatus>('all');
  const [isLoading, setIsLoading] = useState(true);

  const fetchHuts = async () => {
    try {
      const [hutData, tableData] = await Promise.all([getHuts(), getTables()]);
      const combined: HutTable[] = [
        ...hutData,
        ...tableData.map((t) => ({
          ...t,
          name: t.name || `Table ${t.table_number}`,
        })) as HutTable[],
      ];
      setHuts(combined);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHuts();
    const unsubHuts = subscribeToHuts(() => fetchHuts());
    const unsubTables = subscribeToTables(() => fetchHuts());
    return () => {
      unsubHuts();
      unsubTables();
    };
  }, []);

  const counts = {
    all: huts.length,
    free: huts.filter((h) => h.status === 'free' || h.status === 'available').length,
    occupied: huts.filter((h) => h.status.startsWith('occupied') || h.status === 'payment_pending').length,
    reserved: huts.filter((h) => h.status === 'reserved').length,
    cleaning: huts.filter((h) => h.status === 'cleaning').length,
  };

  const filteredHuts = huts.filter((h) => {
    if (filter === 'all') return true;
    if (filter === 'free') return h.status === 'free' || h.status === 'available';
    if (filter === 'occupied') return h.status.startsWith('occupied') || h.status === 'payment_pending';
    return h.status === filter;
  });

  const getHutStatusBadge = (status: HutStatus) => {
    if (status === 'free' || status === 'available') {
      return {
        label: 'Free & Ready',
        badgeClass: 'bg-[#EDF2E8] text-[#5E7242] border-[#D5E2CC]',
        dotClass: 'bg-[#7A8B5C]',
      };
    }
    if (status === 'reserved') {
      return {
        label: 'Reserved',
        badgeClass: 'bg-[#F5EDE4] text-[#B98A5E] border-[#E8DCCB]',
        dotClass: 'bg-[#D9A441]',
      };
    }
    if (status === 'cleaning') {
      return {
        label: 'Sanitizing / Reset',
        badgeClass: 'bg-[#F3EBE0] text-[#7A6455] border-[#E8DCCB]',
        dotClass: 'bg-[#A8947F]',
      };
    }
    return {
      label: 'Dining Occupied',
      badgeClass: 'bg-[#F3EBE0] text-[#7A6455] border-[#E8DCCB]',
      dotClass: 'bg-[#B98A5E]',
    };
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-24 text-[#3B2A1E]">
      {/* Header */}
      <section className="bg-[#FFFDF9] border-b border-[#E8DCCB] py-7 px-4 sm:px-6 shadow-2xs">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#7A6455]">
              <span>Outdoor Cabana Network</span>
              <span aria-hidden="true" className="text-[#A8947F]">·</span>
              <span className="text-[#7A8B5C] font-semibold">Live Synced</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-[#3B2A1E] mt-1">
              {t('Bamboo Hut Live Availability')}
            </h1>
            <p className="text-xs sm:text-sm text-[#7A6455] mt-1 max-w-xl font-body">
              {t('Live occupancy status across our garden huts and tables. Scan a QR code on arrival to start ordering.')}
            </p>
          </div>

          <button
            onClick={fetchHuts}
            className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-xs font-medium text-[#3B2A1E] transition-colors self-start md:self-auto min-h-[40px]"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#7A6455]" />
            <span>{t('Refresh Huts')}</span>
          </button>
        </div>
      </section>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-[#FFFDF9] p-4 rounded-xl border border-[#E8DCCB] shadow-warm">
            <span className="text-xs font-medium text-[#7A6455] block font-body">
              {t('Free Huts')}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold font-body tabular-nums text-[#7A8B5C]">
                {counts.free}
              </span>
              <span className="text-xs text-[#A8947F] tabular-nums">/ {counts.all}</span>
            </div>
          </div>

          <div className="bg-[#FFFDF9] p-4 rounded-xl border border-[#E8DCCB] shadow-warm">
            <span className="text-xs font-medium text-[#7A6455] block font-body">
              {t('Currently Dining')}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold font-body tabular-nums text-[#B98A5E]">
                {counts.occupied}
              </span>
              <span className="text-xs text-[#A8947F]">huts</span>
            </div>
          </div>

          <div className="bg-[#FFFDF9] p-4 rounded-xl border border-[#E8DCCB] shadow-warm">
            <span className="text-xs font-medium text-[#7A6455] block font-body">
              {t('Reserved Today')}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold font-body tabular-nums text-[#D9A441]">
                {counts.reserved}
              </span>
              <span className="text-xs text-[#A8947F]">huts</span>
            </div>
          </div>

          <div className="bg-[#FFFDF9] p-4 rounded-xl border border-[#E8DCCB] shadow-warm">
            <span className="text-xs font-medium text-[#7A6455] block font-body">
              {t('Cleaning / Reset')}
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold font-body tabular-nums text-[#7A6455]">
                {counts.cleaning}
              </span>
              <span className="text-xs text-[#A8947F]">huts</span>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {(
            [
              { key: 'all', label: 'All Huts', count: counts.all },
              { key: 'free', label: 'Free Now', count: counts.free },
              { key: 'occupied', label: 'Occupied', count: counts.occupied },
              { key: 'reserved', label: 'Reserved', count: counts.reserved },
              { key: 'cleaning', label: 'Cleaning', count: counts.cleaning },
            ] as const
          ).map((tab) => {
            const isActive = filter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setFilter(tab.key)}
                className={`px-4 py-2 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 min-h-[36px] ${
                  isActive
                    ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                    : 'bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] border border-[#E8DCCB]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`ml-1.5 tabular-nums text-[11px] ${isActive ? 'text-[#EADBC9]' : 'text-[#A8947F]'}`}>
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Huts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredHuts.map((hut) => {
            const statusInfo = getHutStatusBadge(hut.status);

            return (
              <div
                key={hut.id}
                className="bg-[#FFFDF9] rounded-xl p-5 sm:p-6 border border-[#E8DCCB] shadow-warm hover:shadow-warm-lg transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-medium text-[#7A6455] uppercase tracking-wider font-body">
                        {hut.hut_number || hut.table_number}
                      </span>
                      <h3 className="text-base sm:text-lg font-heading font-semibold text-[#3B2A1E] mt-0.5">
                        {hut.name}
                      </h3>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center gap-1.5 shrink-0 ${statusInfo.badgeClass}`}
                    >
                      <span className={`w-2 h-2 rounded-full ${statusInfo.dotClass}`} />
                      <span>{statusInfo.label}</span>
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#7A6455] font-body">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#A8947F] shrink-0" />
                      <span>{hut.location_note || 'Garden Lawn'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-[#A8947F] shrink-0" />
                      <span>Comfortably seats {hut.capacity} guests</span>
                    </div>
                  </div>
                </div>

                {/* Footer action button */}
                <div className="pt-3 border-t border-[#E8DCCB] flex items-center justify-between">
                  <span className="text-[11px] font-body text-[#A8947F] uppercase">
                    code: {hut.code}
                  </span>
                  <Link
                    to={`/t/${hut.code}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition active:scale-[0.98] min-h-[38px]"
                  >
                    <span>{t('View Menu')}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#EADBC9]" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
