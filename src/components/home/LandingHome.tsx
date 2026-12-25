import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  ArrowRight,
  Flame,
  Clock,
  MapPin,
  Sparkles,
  UtensilsCrossed,
  ShieldCheck,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { getHuts, getTables, getMenu } from '../../lib/api';
import { HutTable, MenuItem } from '../../types/database';
import { formatPKR } from '../../utils/calculations';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import heroImg from '../../assets/images/bamboo_bites_hero_1797778564890.jpg';

export const LandingHome: React.FC = () => {
  const { t } = useLanguage();
  const { settings } = useSettings();
  const [huts, setHuts] = useState<HutTable[]>([]);
  const [featuredItems, setFeaturedItems] = useState<MenuItem[]>([]);

  useEffect(() => {
    Promise.all([getHuts(), getTables()]).then(([hutData, tableData]) => {
      setHuts([
        ...hutData,
        ...tableData.map((t) => ({ ...t, name: t.name || `Table ${t.table_number}` })) as any,
      ]);
    });
    getMenu().then((m) => setFeaturedItems(m.items.slice(0, 4)));
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#3B2A1E] pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#FFFDF9] border-b border-[#E8DCCB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Headline & CTA */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F3EBE0] text-[#7A6455] text-xs font-medium border border-[#E8DCCB]">
                <span>🎋 Open-Air Cabana Dining</span>
                <span aria-hidden="true" className="text-[#A8947F]">·</span>
                <span>Lahore, Pakistan</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-semibold tracking-tight text-[#3B2A1E] leading-tight">
                Flavors Under the Stars in Traditional Bamboo Huts
              </h1>

              <p className="text-sm sm:text-base text-[#7A6455] leading-relaxed max-w-xl font-body">
                Scan your hut&rsquo;s QR code to order authentic Desi Chicken Karahi, smoky charcoal Seekh Kababs, clay-handi Dum Biryani, and fresh tandoori naans straight from your private cabana.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#select-hut"
                  className="px-5 py-3.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-sm flex items-center gap-2 shadow-warm active:scale-[0.98] transition min-h-[44px]"
                >
                  <QrCode className="w-4 h-4 text-[#EADBC9]" />
                  <span>Select Your Hut to Order</span>
                </a>
                <Link
                  to="/availability"
                  className="px-5 py-3.5 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] font-medium text-sm border border-[#E8DCCB] transition min-h-[44px] flex items-center justify-center"
                >
                  View Hut Availability
                </Link>
                <Link
                  to="/reserve"
                  className="px-5 py-3.5 rounded-full bg-[#EADBC9] hover:bg-[#D5C2AD] text-[#6B4A32] font-medium text-sm transition min-h-[44px] flex items-center justify-center"
                >
                  Reserve a Hut &rarr;
                </Link>
              </div>

              {/* Trust markers */}
              <div className="pt-4 border-t border-[#E8DCCB] flex flex-wrap gap-6 text-xs text-[#7A6455] font-body">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#7A8B5C]" />
                  <span>Realtime Order Tracking</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#7A8B5C]" />
                  <span>One-Tap Call Waiter</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#7A8B5C]" />
                  <span>100% Desi Charcoal Grills</span>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Visual Asset */}
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden shadow-warm-lg border border-[#E8DCCB] aspect-video lg:aspect-4/3 bg-[#F3EBE0]">
                <img
                  src={heroImg}
                  alt="Bamboo Bites open-air restaurant garden with ambient string lights"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-4 left-4 right-4 text-[#FFFDF9]">
                  <span className="text-xs font-semibold text-[#EADBC9] uppercase tracking-wider block">
                    Bamboo Cabanas · Garden Lawn
                  </span>
                  <span className="text-sm font-heading font-semibold">
                    Twilight dining illuminated with warm lanterns
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-16">
        {/* Table / Hut Selector Grid */}
        <section id="select-hut" className="space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#B98A5E]">
              QR Scan · Digital Menu
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-[#3B2A1E]">
              Select Your Hut or Cabana
            </h2>
            <p className="text-xs sm:text-sm text-[#7A6455] font-body">
              In the restaurant, you simply scan the QR code on your table standee. Click any hut below to launch the live dining menu:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {huts.map((hut) => {
              const isFree = hut.status === 'free';
                             const isOccupied = hut.status.startsWith('occupied');

              return (
                <Link
                  key={hut.id}
                  to={`/t/${hut.code}`}
                  className="group bg-[#FFFDF9] rounded-xl p-5 border border-[#E8DCCB] shadow-warm hover:shadow-warm-lg hover:border-[#B98A5E] transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-body font-medium text-[#7A6455] uppercase tracking-wider">
                        {hut.hut_number || hut.table_number}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase font-body ${
                          isFree
                            ? 'bg-[#EDF2E8] text-[#5E7242] border border-[#D5E2CC]'
                            : isOccupied
                            ? 'bg-[#F3EBE0] text-[#7A6455] border border-[#E8DCCB]'
                            : 'bg-[#F5EDE4] text-[#B98A5E] border border-[#E8DCCB]'
                        }`}
                      >
                        {hut.status}
                      </span>
                    </div>

                    <h3 className="text-base font-heading font-semibold text-[#3B2A1E] group-hover:text-[#6B4A32] transition-colors">
                      {hut.name}
                    </h3>

                    <div className="text-xs text-[#7A6455] space-y-1 font-body">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#A8947F] shrink-0" />
                        <span className="truncate">{hut.location_note}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#A8947F] shrink-0" />
                        <span>Seats {hut.capacity} Guests</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#E8DCCB] flex items-center justify-between text-xs font-medium text-[#6B4A32] font-body">
                    <span>Enter Hut Menu</span>
                    <ArrowRight className="w-4 h-4 text-[#B98A5E] group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Signature Dishes */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#B98A5E]">
                Chef Specialities
              </span>
              <h2 className="text-2xl sm:text-3xl font-heading font-semibold text-[#3B2A1E]">
                Signature Pakistani Offerings
              </h2>
            </div>
            <Link
              to="/t/hut-1"
              className="text-xs font-medium text-[#6B4A32] hover:underline flex items-center gap-1 font-body"
            >
              <span>Explore Complete 6-Course Menu</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#B98A5E]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredItems.map((item) => (
              <div
                key={item.id}
                className="bg-[#FFFDF9] rounded-xl overflow-hidden border border-[#E8DCCB] shadow-warm hover:shadow-warm-lg hover:border-[#B98A5E] transition flex flex-col justify-between"
              >
                <div className="relative h-44 bg-[#F3EBE0]">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#7A6455]">
                      <UtensilsCrossed className="w-8 h-8 opacity-40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-[#3B2A1E]/85 text-[#FFFDF9] font-body tabular-nums text-xs font-semibold backdrop-blur-xs">
                    {formatPKR(item.price)}
                  </span>
                </div>

                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-heading font-semibold text-[#3B2A1E] leading-snug">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#7A6455] line-clamp-2 mt-1 font-body">
                      {item.description}
                    </p>
                  </div>

                  <Link
                    to="/t/hut-1"
                    className="w-full py-2.5 rounded-full bg-[#F3EBE0] hover:bg-[#6B4A32] hover:text-[#FFFDF9] text-[#3B2A1E] text-xs font-medium text-center transition min-h-[38px] flex items-center justify-center font-body mt-3"
                  >
                    Order in Hut
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-[#E8DCCB] bg-[#FFFDF9] py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#7A6455] font-body">
          <div className="flex items-center gap-2 font-heading font-semibold text-sm text-[#3B2A1E]">
            <span>🎋</span>
            <span>{settings?.restaurant_name || 'Bamboo Bites'} · Pakistan</span>
          </div>
          <div>
            Open Daily {settings?.opening_time || '12:00 PM'} &ndash; {settings?.closing_time || '01:00 AM'} · {settings?.address || 'Ring Road Lawn, Lahore'} · {settings?.contact_phone || '+92 300 8472910'}
          </div>
          <div className="flex items-center gap-4">
            <Link to="/availability" className="hover:text-[#3B2A1E] transition-colors">
              Hut Status
            </Link>
            <Link to="/track" className="hover:text-[#3B2A1E] transition-colors">
              Track Order
            </Link>
            <Link to="/reserve" className="font-semibold text-[#6B4A32] hover:underline">
              Reserve a Hut
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
