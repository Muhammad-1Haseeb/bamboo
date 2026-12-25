import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCart } from '../../context/CartContext';
import { formatPKR, calculateOrderPricing } from '../../utils/calculations';
import { placeOrder } from '../../lib/api';
import { saveLastOrderToken } from './TrackOrder';
import { HutTable } from '../../types/database';
import { useLanguage } from '../../context/LanguageContext';
import { useSettings } from '../../context/SettingsContext';

interface CartDrawerProps {
  currentHut: HutTable | null;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ currentHut }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { settings } = useSettings();
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    existingOrderId,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isCartOpen) return null;

  const pricingInputs = cart.map((ci) => ({
    basePrice: ci.unitPrice,
    quantity: ci.quantity,
    optionsPriceDelta: 0,
  }));

  const pricing = calculateOrderPricing(
    pricingInputs,
    settings?.tax_percentage ?? 0,
    settings?.service_charge_percentage ?? 0
  );

  const handlePlaceOrder = async () => {
    if (!currentHut) {
      setErrorMessage('Please scan a valid hut QR code before ordering.');
      return;
    }

    if (settings?.is_ordering_enabled === false) {
      setErrorMessage('Kitchen is currently not accepting new orders.');
      return;
    }

    if (cart.length === 0) {
      setErrorMessage('Your cart is empty. Please select some delicious dishes.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const itemsPayload = cart.map((ci) => ({
        itemId: ci.item.id,
        productId: ci.item.id,
        name: ci.item.name,
        price: ci.unitPrice,
        quantity: ci.quantity,
        selectedOptionIds: ci.selectedOptions.map((o) => o.option.id),
        notes: ci.notes,
      }));

      const isHut = !!(currentHut as any)?.hut_number;
      const result = await placeOrder({
        tableId: isHut ? null : currentHut.id,
        hutId: isHut ? currentHut.id : null,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: orderNotes.trim() || undefined,
        items: itemsPayload,
        existingOrderId: existingOrderId || undefined,
      });

      if (result.success) {
        // Confetti celebration
        try {
          confetti({
            particleCount: 60,
            spread: 70,
            origin: { y: 0.7 },
            colors: ['#0F382A', '#C89B53', '#FDE047'],
          });
        } catch {
          // ignore if canvas blocked
        }

        clearCart();
        setIsCartOpen(false);
        saveLastOrderToken(result.orderToken, result.orderNumber);
        navigate(`/order/${result.orderToken}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to place order';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end transition-opacity animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
    >
      <div className="w-full max-w-md bg-[#FFFDF9] h-full shadow-warm-lg flex flex-col overflow-hidden animate-in slide-in-from-right duration-250 border-l border-[#E8DCCB]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#E8DCCB] flex items-center justify-between bg-[#FAF6F0]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#6B4A32] text-[#FFFDF9] flex items-center justify-center font-bold shadow-warm">
              <ShoppingBag className="w-4 h-4 text-[#EADBC9]" />
            </div>
            <div>
              <h2 id="cart-title" className="text-base sm:text-lg font-heading font-semibold text-[#3B2A1E]">
                {existingOrderId
                  ? t('Add More Items to Order')
                  : t('Your Dining Order')}
              </h2>
              <p className="text-xs text-[#7A6455] font-medium font-body">
                {currentHut ? `${currentHut.name} · ${currentHut.hut_number || currentHut.table_number}` : settings?.restaurant_name || 'Bamboo Bites'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="w-8 h-8 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center transition-colors"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Alert if any */}
        {errorMessage && (
          <div className="mx-4 mt-3 p-3 text-xs font-medium text-[#C2674A] bg-[#F9EBE6] border border-[#F0D0C7] rounded-xl font-body">
            {errorMessage}
          </div>
        )}

        {/* Cart items list */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {cart.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-[#7A6455]">
              <div className="w-14 h-14 rounded-full bg-[#F3EBE0] flex items-center justify-center mb-3 text-[#A8947F]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-heading font-semibold text-[#3B2A1E]">{t('Your cart is empty')}</h3>
              <p className="text-xs text-[#7A6455] mt-1 max-w-xs font-body">
                {t('Add hot karahi, kababs, or fresh naan to start your order.')}
              </p>
            </div>
          ) : (
            cart.map((ci) => (
              <div
                key={ci.id}
                className="p-3.5 rounded-xl border border-[#E8DCCB] bg-[#FFFDF9] hover:border-[#B98A5E] shadow-2xs transition space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <h4 className="text-sm font-heading font-semibold text-[#3B2A1E] leading-snug">
                      {t(ci.item.name, ci.item.name_ur)}
                    </h4>
                    <p className="text-xs font-body tabular-nums text-[#B98A5E] font-medium mt-0.5">
                      {formatPKR(ci.unitPrice)} each
                    </p>
                  </div>
                  <button
                    onClick={() => removeFromCart(ci.id)}
                    className="text-[#A8947F] hover:text-[#C2674A] transition p-1"
                    aria-label={`Remove ${ci.item.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Selected Options Snapshot */}
                {ci.selectedOptions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-[#7A6455]">
                    {ci.selectedOptions.map((opt, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F3EBE0] text-[#7A6455] font-body text-[11px]"
                      >
                        {opt.groupName}: {opt.option.name}
                        {opt.option.price_delta > 0 && ` (+${formatPKR(opt.option.price_delta)})`}
                      </span>
                    ))}
                  </div>
                )}

                {ci.notes && (
                  <p className="text-[11px] italic text-[#7A6455] bg-[#F3EBE0]/80 p-2 rounded-lg border border-[#E8DCCB] font-body">
                    Note: &ldquo;{ci.notes}&rdquo;
                  </p>
                )}

                {/* Quantity and Line Total */}
                <div className="flex items-center justify-between pt-1 border-t border-[#E8DCCB]">
                  <div className="flex items-center gap-2 bg-[#F3EBE0] px-2.5 py-1 rounded-full border border-[#E8DCCB]">
                    <button
                      onClick={() => updateQuantity(ci.id, -1)}
                      className="w-5 h-5 flex items-center justify-center text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#EADBC9] rounded-full transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-medium font-body tabular-nums w-4 text-center text-[#3B2A1E]">
                      {ci.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(ci.id, 1)}
                      className="w-5 h-5 flex items-center justify-center text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#EADBC9] rounded-full transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="text-sm font-semibold font-body tabular-nums text-[#3B2A1E]">
                    {formatPKR(ci.totalPrice)}
                  </span>
                </div>
              </div>
            ))
          )}

          {/* Customer contact fields */}
          {cart.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#FAF6F0] border border-[#E8DCCB] space-y-3 font-body">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#3B2A1E]">
                {t('Dining Details (Optional)')}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="customer-name" className="text-[11px] font-medium text-[#7A6455] block mb-1">
                    {t('Your Name')}
                  </label>
                  <input
                    id="customer-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Bilal"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8DCCB] bg-[#FFFDF9] text-[#3B2A1E] placeholder:text-[#A8947F] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  />
                </div>
                <div>
                  <label htmlFor="customer-phone" className="text-[11px] font-medium text-[#7A6455] block mb-1">
                    {t('Mobile Number')}
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8DCCB] bg-[#FFFDF9] text-[#3B2A1E] placeholder:text-[#A8947F] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="order-notes" className="text-[11px] font-medium text-[#7A6455] block mb-1">
                  {t('Kitchen Instructions')}
                </label>
                <input
                  id="order-notes"
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="e.g. please bring naans hot, extra green chutney"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#E8DCCB] bg-[#FFFDF9] text-[#3B2A1E] placeholder:text-[#A8947F] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Pricing Summary & Checkout Button */}
        {cart.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-[#E8DCCB] bg-[#FAF6F0] space-y-3 font-body">
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[#7A6455]">
                <span>{t('Subtotal')}</span>
                <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(pricing.subtotal)}</span>
              </div>
              {pricing.taxAmount > 0 && (
                <div className="flex items-center justify-between text-[#7A6455]">
                  <span>{t('Sales Tax')} ({settings?.tax_percentage}%)</span>
                  <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(pricing.taxAmount)}</span>
                </div>
              )}
              {pricing.serviceChargeAmount > 0 && (
                <div className="flex items-center justify-between text-[#7A6455]">
                  <span>{t('Service Charge')} ({settings?.service_charge_percentage}%)</span>
                  <span className="tabular-nums font-medium text-[#3B2A1E]">{formatPKR(pricing.serviceChargeAmount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-base font-heading font-semibold text-[#3B2A1E] pt-2 border-t border-[#E8DCCB]">
                <span>{t('Total Amount')}</span>
                <span className="tabular-nums text-[#6B4A32] font-semibold">{formatPKR(pricing.total)}</span>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={isSubmitting || cart.length === 0 || settings?.is_ordering_enabled === false}
              className="w-full py-3.5 px-5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-sm flex items-center justify-center gap-2 shadow-warm-lg active:scale-[0.98] transition min-h-[48px] disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#EADBC9]" />
                  <span>{t('Sending Order to Kitchen...')}</span>
                </>
              ) : (
                <>
                  <span>
                    {existingOrderId
                      ? t('Confirm & Add Items to Order')
                      : `${t('Place Order for')} ${currentHut?.name || 'Hut'}`}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#EADBC9]" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
