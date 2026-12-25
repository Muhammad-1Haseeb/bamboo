import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Languages } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useSettings } from '../../context/SettingsContext';
import { useLanguage } from '../../context/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';
import { formatPKR } from '../../utils/calculations';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const { totalItemCount, subtotal, setIsCartOpen } = useCart();
  const { settings } = useSettings();
  const { isUrdu, toggleLang, t } = useLanguage();

  const isCustomerPage =
    location.pathname.startsWith('/t/') ||
    location.pathname.startsWith('/order/') ||
    location.pathname === '/' ||
    location.pathname === '/availability' ||
    location.pathname === '/reserve' ||
    location.pathname === '/track';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6F0]/95 backdrop-blur-md border-b border-[#E8DCCB] text-[#3B2A1E] transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Brand Wordmark (Single Text Element with subtle icon) */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-xl font-heading font-semibold tracking-tight text-[#3B2A1E] whitespace-nowrap shrink-0 hover:text-[#6B4A32] transition-colors"
          >
            <span className="w-8 h-8 rounded-full bg-[#6B4A32] text-[#FFFDF9] flex items-center justify-center text-sm shadow-warm">
              🎋
            </span>
            <span className="font-heading">{settings?.restaurant_name || 'Bamboo Bites'}</span>
          </Link>

          {/* Zone 2: Clean Customer Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#7A6455]">
            <Link
              to="/"
              className={`hover:text-[#3B2A1E] transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/' ? 'text-[#6B4A32] font-semibold underline underline-offset-4 decoration-[#B98A5E]' : ''
              }`}
            >
              {t('Menu & Huts')}
            </Link>
            <Link
              to="/reserve"
              className={`hover:text-[#3B2A1E] transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/reserve' ? 'text-[#6B4A32] font-semibold underline underline-offset-4 decoration-[#B98A5E]' : ''
              }`}
            >
              {t('Reserve a Hut')}
            </Link>
            <Link
              to="/availability"
              className={`hover:text-[#3B2A1E] transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/availability' ? 'text-[#6B4A32] font-semibold underline underline-offset-4 decoration-[#B98A5E]' : ''
              }`}
            >
              {t('Hut Status')}
            </Link>
            <Link
              to="/track"
              className={`hover:text-[#3B2A1E] transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/track' || location.pathname.startsWith('/order/') ? 'text-[#6B4A32] font-semibold underline underline-offset-4 decoration-[#B98A5E]' : ''
              }`}
            >
              {t('Track Order')}
            </Link>
          </nav>

          {/* Zone 3: Primary Action & Quick Utilities */}
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton />

            {/* Cart Trigger button */}
            {isCustomerPage && (
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#FFFDF9] bg-[#6B4A32] hover:bg-[#5A3D29] rounded-full shadow-warm transition-all whitespace-nowrap shrink-0 active:scale-[0.98] min-h-[44px]"
                aria-label={`View cart with ${totalItemCount} items`}
              >
                <ShoppingBag className="w-4 h-4 text-[#EADBC9]" />
                <span className="hidden sm:inline font-body">{t('Cart')}</span>
                {totalItemCount > 0 ? (
                  <span className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 bg-[#B98A5E] text-[#FFFDF9] font-bold rounded-full text-xs animate-badge-pop tabular-nums">
                      {totalItemCount}
                    </span>
                    <span className="hidden lg:inline text-[#EADBC9] text-xs font-body tabular-nums">
                      {formatPKR(subtotal)}
                    </span>
                  </span>
                ) : (
                  <span className="text-xs text-[#EADBC9]/80 font-normal tabular-nums">0</span>
                )}
              </button>
            )}

            {!isCustomerPage && (
              <Link
                to="/"
                className="px-4 py-2 text-xs sm:text-sm font-medium text-[#FFFDF9] bg-[#6B4A32] hover:bg-[#5A3D29] rounded-full transition-colors whitespace-nowrap shrink-0 shadow-warm min-h-[44px] flex items-center justify-center"
              >
                {t('Customer View')}
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
