import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Search,
  Flame,
  Leaf,
  Plus,
  Bell,
  Receipt,
  UtensilsCrossed,
  Sparkles,
  ShoppingBag,
  Eye,
  AlertCircle,
} from 'lucide-react';
import { getHutByCode, getTableByCode, getMenu } from '../../lib/api';
import { HutTable, Table, MenuCategory, MenuItem, ItemOption } from '../../types/database';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';
import { formatPKR } from '../../utils/calculations';
import { ItemCustomizerModal } from './ItemCustomizerModal';
import { CartDrawer } from './CartDrawer';
import { CallWaiterModal } from './CallWaiterModal';

export const HutMenu: React.FC = () => {
  const { tableCode } = useParams<{ tableCode: string }>();
  const { t } = useLanguage();
  const { settings } = useSettings();
  const { addToCart, setActiveHutCode, totalItemCount, subtotal, setIsCartOpen } = useCart();

  const [hut, setHut] = useState<HutTable | Table | null>(null);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [options, setOptions] = useState<ItemOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  // Modals
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [isWaiterModalOpen, setIsWaiterModalOpen] = useState(false);
  const [waiterModalType, setWaiterModalType] = useState<'call_waiter' | 'request_bill'>('call_waiter');

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      setError(null);
      try {
        let hutData: HutTable | Table | null = await getHutByCode(tableCode || 'hut-1');
        if (!hutData) {
          hutData = await getTableByCode(tableCode || '');
        }
        if (!hutData) {
          setError(`Seating code "${tableCode}" was not found. Please scan the QR code on your dining table or hut.`);
          setIsLoading(false);
          return;
        }

        setHut(hutData);
        setActiveHutCode(hutData.code);

        const menuData = await getMenu();
        setCategories(menuData.categories);
        setItems(menuData.items);
        setOptions(menuData.options);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load restaurant menu');
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [tableCode, setActiveHutCode]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      // Category filter
      if (selectedCategory !== 'all' && it.category_id !== selectedCategory) {
        return false;
      }
      // Veg filter
      if (vegOnly && !it.is_veg) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = it.name.toLowerCase().includes(q);
        const matchNameUr = it.name_ur?.toLowerCase().includes(q);
        const matchDesc = it.description?.toLowerCase().includes(q);
        if (!matchName && !matchNameUr && !matchDesc) return false;
      }
      return true;
    });
  }, [items, selectedCategory, vegOnly, searchQuery]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] p-4 sm:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="h-24 rounded-2xl bg-[#F3EBE0] animate-pulse" />
          <div className="h-11 w-full max-w-md rounded-full bg-[#F3EBE0] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-72 rounded-xl bg-[#FFFDF9] border border-[#E8DCCB] animate-pulse p-4 space-y-3">
                <div className="h-40 rounded-lg bg-[#F3EBE0]" />
                <div className="h-4 w-2/3 bg-[#F3EBE0] rounded" />
                <div className="h-3 w-full bg-[#F3EBE0] rounded" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !hut) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#FFFDF9] rounded-2xl p-8 text-center shadow-warm border border-[#E8DCCB]">
          <div className="w-14 h-14 rounded-full bg-[#F9EBE6] text-[#C2674A] flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-heading font-semibold text-[#3B2A1E]">
            {t('Hut Not Found')}
          </h2>
          <p className="text-sm text-[#7A6455] mt-2 leading-relaxed font-body">
            {error || 'Invalid QR code. Please scan the QR placed on your hut table.'}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              to="/availability"
              className="w-full py-3 rounded-full bg-[#6B4A32] text-[#FFFDF9] font-medium text-sm shadow-warm hover:bg-[#5A3D29] transition min-h-[44px] flex items-center justify-center"
            >
              {t('View All Huts & Availability')}
            </Link>
            <Link
              to="/t/hut-1"
              className="w-full py-2.5 rounded-full bg-[#F3EBE0] text-[#3B2A1E] font-medium text-xs hover:bg-[#EADBC9] transition min-h-[44px] flex items-center justify-center"
            >
              {t('Try Sample Hut 1 (Jasmine)')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-28 text-[#3B2A1E]">
      {/* Soft Hero Strip (No big banner image, elegant warm atmosphere) */}
      <section className="bg-[#FFFDF9] border-b border-[#E8DCCB] py-5 px-4 sm:px-6 shadow-2xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            {/* Pill: You're seated at Hut X */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F3EBE0] border border-[#E8DCCB] text-xs font-medium text-[#7A6455]">
              <span className="w-2 h-2 rounded-full bg-[#7A8B5C]" />
              <span>{t("You're seated at")}: <strong className="text-[#3B2A1E]">{hut.name}</strong> ({(hut as any).hut_number || (hut as any).table_number})</span>
            </div>
            
            <div className="flex items-center gap-3 text-xs text-[#7A6455] font-body">
              <span>{hut.location_note || 'Open-Air Garden Cabana'}</span>
              <span aria-hidden="true" className="text-[#A8947F]">·</span>
              <span>Capacity: {hut.capacity} Guests</span>
              <span aria-hidden="true" className="text-[#A8947F]">·</span>
              <span className="text-[#7A8B5C] font-medium">QR Ordering Active</span>
            </div>
          </div>

          {/* Quick Waiter & Bill Buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                setWaiterModalType('call_waiter');
                setIsWaiterModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] border border-[#E8DCCB] rounded-full transition active:scale-[0.98] min-h-[40px]"
            >
              <Bell className="w-3.5 h-3.5 text-[#B98A5E]" />
              <span>{t('Call Waiter')}</span>
            </button>
            <button
              onClick={() => {
                setWaiterModalType('request_bill');
                setIsWaiterModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#FFFDF9] hover:bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] border border-[#E8DCCB] rounded-full transition active:scale-[0.98] min-h-[40px]"
            >
              <Receipt className="w-3.5 h-3.5 text-[#A8947F]" />
              <span>{t('Request Bill')}</span>
            </button>
          </div>
        </div>
      </section>

      {settings?.is_ordering_enabled === false && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
          <div className="p-3.5 rounded-xl bg-[#F9EBE6] border border-[#C2674A]/30 text-[#C2674A] text-xs font-medium">
            Kitchen is currently not accepting new orders. You can still browse the menu.
          </div>
        </div>
      )}

      {/* Main Menu Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
        {/* Sticky Filters & Category Bar */}
        <div className="sticky top-16 z-30 bg-[#FAF6F0]/95 backdrop-blur-md py-3 space-y-3 -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A8947F]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search Karahi, Seekh Kabab, Biryani')}
                className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-[#FFFDF9] text-[#3B2A1E] placeholder:text-[#A8947F] rounded-full border border-[#E8DCCB] shadow-warm focus:outline-none focus:ring-2 focus:ring-[#6B4A32] font-body"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#A8947F] hover:text-[#3B2A1E]"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Veg toggle */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setVegOnly((v) => !v)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition-all min-h-[38px] ${
                  vegOnly
                    ? 'border-[#7A8B5C] bg-[#EDF2E8] text-[#5E7242] shadow-xs'
                    : 'border-[#E8DCCB] bg-[#FFFDF9] text-[#7A6455] hover:text-[#3B2A1E]'
                }`}
              >
                <Leaf className="w-3.5 h-3.5 text-[#7A8B5C]" />
                <span>{t('Vegetarian Only')}</span>
              </button>
            </div>
          </div>

          {/* Sticky horizontal category chips (active fills brown #6B4A32) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 min-h-[36px] ${
                selectedCategory === 'all'
                  ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                  : 'bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] border border-[#E8DCCB]'
              }`}
            >
              {t('All Dishes')} ({items.length})
            </button>
            {categories.map((cat) => {
              const count = items.filter((i) => i.category_id === cat.id).length;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-2 text-xs font-medium rounded-full transition-all whitespace-nowrap shrink-0 min-h-[36px] ${
                    isActive
                      ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                      : 'bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] border border-[#E8DCCB]'
                  }`}
                >
                  <span>{t(cat.name, cat.name_ur)}</span>
                  <span className={`ml-1.5 text-[11px] tabular-nums ${isActive ? 'text-[#EADBC9]' : 'text-[#A8947F]'}`}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Items Grid */}
        <div className="mt-4">
          {filteredItems.length === 0 ? (
            <div className="bg-[#FFFDF9] rounded-2xl p-12 text-center border border-[#E8DCCB] shadow-warm">
              <UtensilsCrossed className="w-10 h-10 text-[#A8947F] mx-auto mb-3 opacity-60" />
              <h3 className="text-base font-heading font-semibold text-[#3B2A1E]">
                {t('No dishes match your filter')}
              </h3>
              <p className="text-xs text-[#7A6455] mt-1 font-body">
                {t('Try searching for another keyword or clear category filters.')}
              </p>
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setVegOnly(false);
                }}
                className="mt-4 px-4 py-2 text-xs font-medium bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] rounded-full transition min-h-[40px]"
              >
                {t('Reset Filters')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredItems.map((item, idx) => {
                const itemOptions = options.filter((o) => o.item_id === item.id);
                const hasOptions = itemOptions.length > 0;

                return (
                  <div
                    key={item.id}
                    className={`group bg-[#FFFDF9] rounded-xl border border-[#E8DCCB] shadow-warm overflow-hidden flex flex-col transition-all duration-200 animate-fade-in ${
                      !item.is_available ? 'opacity-60 grayscale-40 bg-[#FAF6F0]' : 'hover:border-[#B98A5E] hover:shadow-warm-lg'
                    }`}
                    style={{ animationDelay: `${Math.min(idx * 40, 320)}ms` }}
                  >
                    {/* Item Image */}
                    <div className="relative h-44 sm:h-48 w-full bg-[#F3EBE0] overflow-hidden">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-full h-full bg-[#F3EBE0] flex items-center justify-center text-[#7A6455]">
                          <UtensilsCrossed className="w-8 h-8 opacity-40" />
                        </div>
                      )}

                      {/* Gentle contrast scrim */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

                      {/* Sold Out Overlay */}
                      {!item.is_available && (
                        <div className="absolute inset-0 bg-[#3B2A1E]/70 backdrop-blur-2xs flex items-center justify-center">
                          <span className="px-3.5 py-1 bg-[#C2674A] text-[#FFFDF9] font-medium text-xs rounded-full uppercase tracking-wider shadow-warm">
                            {t('Sold Out Today')}
                          </span>
                        </div>
                      )}

                      {/* Dietary / Spice indicator */}
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        {item.is_veg && (
                          <span
                            className="w-6 h-6 rounded-full bg-[#7A8B5C] text-white flex items-center justify-center shadow-xs"
                            title="Pure Vegetarian"
                          >
                            <Leaf className="w-3.5 h-3.5" />
                          </span>
                        )}
                        {item.spice_level > 0 && (
                          <span
                            className="flex items-center px-2 py-0.5 rounded-full bg-black/60 text-[#D9A441] text-[11px] font-medium backdrop-blur-xs"
                            title={`Spice Level: ${item.spice_level}/3`}
                          >
                            {Array.from({ length: item.spice_level }).map((_, i) => (
                              <Flame key={i} className="w-3 h-3 text-[#C2674A] fill-[#C2674A]" />
                            ))}
                          </span>
                        )}
                      </div>

                      {/* Price on Image (Tabular figures) */}
                      <div className="absolute bottom-3 right-3">
                        <span className="px-2.5 py-1 rounded-full bg-[#3B2A1E]/85 text-[#FFFDF9] font-body font-semibold text-xs tabular-nums backdrop-blur-xs shadow-xs">
                          {formatPKR(item.price)}
                        </span>
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="text-base font-heading font-semibold text-[#3B2A1E] leading-snug">
                          {t(item.name, item.name_ur)}
                        </h3>
                        {item.description && (
                          <p className="text-xs text-[#7A6455] mt-1.5 line-clamp-2 leading-relaxed font-body">
                            {t(item.description, item.description_ur)}
                          </p>
                        )}
                      </div>

                      {/* Action footer */}
                      <div className="pt-3 border-t border-[#E8DCCB] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#A8947F] font-body">
                          {hasOptions ? t('Customizable') : t('Standard portion')}
                        </span>

                        <button
                          onClick={() => {
                            if (!item.is_available) return;
                            if (hasOptions) {
                              setCustomizingItem(item);
                            } else {
                              addToCart(item, 1, []);
                            }
                          }}
                          disabled={!item.is_available}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-xs shadow-warm transition active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed min-h-[40px]"
                          aria-label={`Add ${item.name} to order`}
                        >
                          <Plus className="w-3.5 h-3.5 text-[#EADBC9]" />
                          <span>{hasOptions ? t('Customize') : t('Add')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Floating Bottom Cart Bar (slides up when cart is non-empty) */}
      {totalItemCount > 0 && (
        <div className="fixed bottom-3 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-40 animate-sheet-slide-up">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full py-3.5 px-5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-sm shadow-warm-lg flex items-center justify-between transition active:scale-[0.98] min-h-[48px]"
            aria-label="View Order Cart"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-full bg-[#B98A5E] text-[#FFFDF9] flex items-center justify-center font-bold text-xs tabular-nums animate-badge-pop">
                {totalItemCount}
              </span>
              <span className="font-body">{t('View Order')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="tabular-nums text-[#EADBC9] font-semibold">{formatPKR(subtotal)}</span>
              <span className="text-[#EADBC9]">&rarr;</span>
            </div>
          </button>
        </div>
      )}

      {/* Customizer Modal */}
      {customizingItem && (
        <ItemCustomizerModal
          item={customizingItem}
          options={options.filter((o) => o.item_id === customizingItem.id)}
          isOpen={Boolean(customizingItem)}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={(item, qty, selOpts, notes) => addToCart(item, qty, selOpts, notes)}
        />
      )}

      {/* Cart Drawer */}
      <CartDrawer currentHut={hut as any} />

      {/* Call Waiter Modal */}
      {hut && isWaiterModalOpen && (
        <CallWaiterModal
          currentHut={hut}
          isOpen={isWaiterModalOpen}
          onClose={() => setIsWaiterModalOpen(false)}
          initialType={waiterModalType}
        />
      )}
    </div>
  );
};
