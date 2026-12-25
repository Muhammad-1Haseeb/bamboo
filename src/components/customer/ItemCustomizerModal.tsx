import React, { useState } from 'react';
import { X, Plus, Minus, Flame, Sparkles } from 'lucide-react';
import { MenuItem, ItemOption } from '../../types/database';
import { CartOptionSelection } from '../../context/CartContext';
import { formatPKR } from '../../utils/calculations';
import { useLanguage } from '../../context/LanguageContext';

interface ItemCustomizerModalProps {
  item: MenuItem;
  options: ItemOption[];
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (
    item: MenuItem,
    quantity: number,
    selectedOptions: CartOptionSelection[],
    notes?: string
  ) => void;
}

export const ItemCustomizerModal: React.FC<ItemCustomizerModalProps> = ({
  item,
  options,
  isOpen,
  onClose,
  onAddToCart,
}) => {
  const { t } = useLanguage();
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  // Group options by group_name
  const groupedOptions = options.reduce<Record<string, ItemOption[]>>((acc, opt) => {
    if (!acc[opt.group_name]) {
      acc[opt.group_name] = [];
    }
    acc[opt.group_name].push(opt);
    return acc;
  }, {});

  // Default selection: pick first item for required groups
  const [selectedOptions, setSelectedOptions] = useState<Record<string, ItemOption>>(() => {
    const initial: Record<string, ItemOption> = {};
    Object.entries(groupedOptions).forEach(([groupName, groupOpts]) => {
      if (groupOpts.some((o) => o.is_required) && groupOpts.length > 0) {
        initial[groupName] = groupOpts[0];
      }
    });
    return initial;
  });

  if (!isOpen) return null;

  const handleOptionToggle = (groupName: string, opt: ItemOption, isRequired: boolean) => {
    setSelectedOptions((prev) => {
      const next = { ...prev };
      if (isRequired) {
        next[groupName] = opt;
      } else {
        if (next[groupName]?.id === opt.id) {
          delete next[groupName];
        } else {
          next[groupName] = opt;
        }
      }
      return next;
    });
  };

  const optionsDelta = Object.values(selectedOptions).reduce(
    (acc, opt) => acc + (opt.price_delta || 0),
    0
  );
  const unitPrice = item.price + optionsDelta;
  const totalPrice = unitPrice * quantity;

  const handleConfirm = () => {
    const formattedSelections: CartOptionSelection[] = Object.entries(selectedOptions).map(
      ([groupName, option]) => ({
        groupName,
        option,
      })
    );

    onAddToCart(item, quantity, formattedSelections, notes.trim() || undefined);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs p-0 sm:p-4 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-item-title"
    >
      <div className="w-full sm:max-w-lg bg-[#FFFDF9] rounded-t-2xl sm:rounded-2xl shadow-warm-lg border border-[#E8DCCB] overflow-hidden flex flex-col max-h-[92vh] animate-sheet-slide-up sm:animate-fade-in">
        {/* Drag handle for mobile touch ergonomics */}
        <div className="w-10 h-1 bg-[#E8DCCB] rounded-full mx-auto my-3 sm:hidden" />

        {/* Header with image or title */}
        <div className="relative">
          {item.image_url ? (
            <div className="h-44 sm:h-52 w-full relative bg-[#F3EBE0]">
              <img
                src={item.image_url}
                alt={item.name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <button
                onClick={onClose}
                className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors"
                aria-label="Close customizer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <h3 id="modal-item-title" className="text-xl font-heading font-semibold text-white drop-shadow-sm">
                  {t(item.name, item.name_ur)}
                </h3>
                <p className="text-[#EADBC9] font-medium text-sm tabular-nums mt-0.5">
                  {formatPKR(item.price)}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-5 border-b border-[#E8DCCB] flex items-start justify-between">
              <div>
                <h3 id="modal-item-title" className="text-xl font-heading font-semibold text-[#3B2A1E]">
                  {t(item.name, item.name_ur)}
                </h3>
                <p className="text-[#B98A5E] font-medium text-sm tabular-nums mt-0.5">
                  {formatPKR(item.price)}
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-[#F3EBE0] text-[#7A6455] hover:text-[#3B2A1E] flex items-center justify-center hover:bg-[#EADBC9] transition-colors"
                aria-label="Close customizer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Option Groups */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {item.description && (
            <p className="text-xs sm:text-sm text-[#7A6455] leading-relaxed font-body">
              {t(item.description, item.description_ur)}
            </p>
          )}

          {/* Option groups */}
          {Object.entries(groupedOptions).map(([groupName, groupOpts]) => {
            const isRequired = groupOpts.some((o) => o.is_required);
            return (
              <div key={groupName} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider font-body">
                    {groupName}
                  </h4>
                  <span className="text-[11px] font-medium text-[#A8947F] font-body">
                    {isRequired ? (
                      <span className="text-[#C2674A] font-semibold">* Required</span>
                    ) : (
                      'Optional'
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {groupOpts.map((opt) => {
                    const isSelected = selectedOptions[groupName]?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleOptionToggle(groupName, opt, isRequired)}
                        className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all min-h-[44px] ${
                          isSelected
                            ? 'border-[#6B4A32] bg-[#EADBC9]/40 text-[#3B2A1E] shadow-xs'
                            : 'border-[#E8DCCB] hover:border-[#B98A5E] bg-[#FFFDF9] text-[#7A6455]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'border-[#6B4A32] bg-[#6B4A32]'
                                : 'border-[#A8947F] bg-white'
                            }`}
                          >
                            {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[#FFFDF9]" />}
                          </div>
                          <span className="text-xs sm:text-sm font-body font-medium">{t(opt.name, opt.name_ur)}</span>
                        </div>
                        <span className="text-xs font-body tabular-nums text-[#7A6455]">
                          {opt.price_delta > 0 ? `+${formatPKR(opt.price_delta)}` : 'Included'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Special Instructions Note */}
          <div className="space-y-1.5">
            <label htmlFor="customizer-notes" className="text-xs font-medium text-[#7A6455] uppercase tracking-wider font-body">
              {t('Special Kitchen Instructions')}
            </label>
            <input
              id="customizer-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. less spicy, extra green chillies, well done naan"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-[#E8DCCB] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] bg-[#FAF6F0] text-[#3B2A1E] placeholder:text-[#A8947F] font-body"
              maxLength={150}
            />
          </div>
        </div>

        {/* Footer sticky bar with quantity stepper and add button */}
        <div className="p-4 sm:p-5 border-t border-[#E8DCCB] bg-[#FFFDF9] flex items-center justify-between gap-3">
          {/* Quantity stepper */}
          <div className="flex items-center gap-2.5 bg-[#F3EBE0] px-3 py-1.5 rounded-full border border-[#E8DCCB]">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              className="w-7 h-7 flex items-center justify-center rounded-full text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#EADBC9] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-medium font-body tabular-nums w-5 text-center text-[#3B2A1E]">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="w-7 h-7 flex items-center justify-center rounded-full text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#EADBC9] transition-colors"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Add to Cart button */}
          <button
            onClick={handleConfirm}
            className="flex-1 py-3 px-5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-xs sm:text-sm flex items-center justify-between shadow-warm active:scale-[0.98] transition-transform min-h-[44px]"
          >
            <span className="font-body">{t('Add to Order')}</span>
            <span className="tabular-nums font-semibold text-[#EADBC9]">{formatPKR(totalPrice)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
