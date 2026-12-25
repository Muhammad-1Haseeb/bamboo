import React, { useState } from 'react';
import { X, Bell, Receipt, Droplet, Sparkles, CheckCircle2, Loader2 } from 'lucide-react';
import { createServiceRequest } from '../../lib/api';
import { Hut, Table, HutTable, ServiceRequestType } from '../../types/database';
import { useLanguage } from '../../context/LanguageContext';

interface CallWaiterModalProps {
  currentHut: Hut | Table | HutTable;
  isOpen: boolean;
  onClose: () => void;
  orderId?: string;
  initialType?: ServiceRequestType;
}

export const CallWaiterModal: React.FC<CallWaiterModalProps> = ({
  currentHut,
  isOpen,
  onClose,
  orderId,
  initialType = 'call_waiter',
}) => {
  const { t } = useLanguage();
  const [requestType, setRequestType] = useState<ServiceRequestType>(initialType);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSend = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      // Let the API resolve table vs hut from the database (more reliable than
      // guessing from hut_number, which may be null on some records).
      await createServiceRequest(currentHut.id, requestType, notes.trim() || undefined, orderId);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 2400);
    } catch (e) {
      console.error(e);
      setErrorMsg(e instanceof Error ? e.message : 'Request failed. Please try again or call a waiter directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const options: { type: ServiceRequestType; label: string; labelUr?: string; icon: React.ReactNode; desc: string }[] = [
    {
      type: 'call_waiter',
      label: 'Call Waiter / Captain',
      icon: <Bell className="w-5 h-5 text-amber-600" />,
      desc: 'Request table assistance or menu questions',
    },
    {
      type: 'request_bill',
      label: 'Request Bill / Payment',
      icon: <Receipt className="w-5 h-5 text-emerald-600" />,
      desc: 'Ready to pay via Cash, Card, or JazzCash',
    },
    {
      type: 'water_refill',
      label: 'Chilled Water Refill',
      icon: <Droplet className="w-5 h-5 text-blue-600" />,
      desc: 'Fresh mineral or chilled drinking water',
    },
    {
      type: 'clean_table',
      label: 'Clean Table & Cutlery',
      icon: <Sparkles className="w-5 h-5 text-purple-600" />,
      desc: 'Table wipe down, extra plates, or fresh tissues',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md bg-[#FFFDF9] rounded-t-2xl sm:rounded-2xl shadow-warm-lg p-5 sm:p-6 text-[#3B2A1E] border border-[#E8DCCB] animate-sheet-slide-up sm:animate-fade-in max-h-[90vh] overflow-y-auto">
        {/* Bottom sheet drag handle for mobile */}
        <div className="w-10 h-1 bg-[#E8DCCB] rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between pb-3.5 border-b border-[#E8DCCB]">
          <div>
            <h3 className="text-base sm:text-lg font-heading font-semibold text-[#3B2A1E]">
              {t('Hut Service Request')}
            </h3>
            <p className="text-xs text-[#7A6455] font-medium font-body mt-0.5">
              {currentHut.name} · {(currentHut as any).hut_number || currentHut.table_number}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F3EBE0] flex items-center justify-center text-[#7A6455] hover:text-[#3B2A1E] hover:bg-[#EADBC9] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <div className="py-8 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-[#EDF2E8] text-[#5E7242] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-heading font-semibold text-[#3B2A1E]">
              {t('Captain Alerted!')}
            </h4>
            <p className="text-xs text-[#7A6455] max-w-xs font-body">
              {t(
                'Our service staff received a chime and is on their way to your hut.')}
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-2.5">
              {options.map((opt) => {
                const isSelected = requestType === opt.type;
                return (
                  <button
                    key={opt.type}
                    onClick={() => setRequestType(opt.type)}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all min-h-[44px] ${
                      isSelected
                        ? 'border-[#6B4A32] bg-[#EADBC9]/40 shadow-xs'
                        : 'border-[#E8DCCB] hover:border-[#B98A5E] bg-[#FFFDF9]'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-[#F3EBE0] shrink-0 mt-0.5">{opt.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-[#3B2A1E] font-body">
                        {t(opt.label, opt.labelUr)}
                      </div>
                      <div className="text-[11px] text-[#7A6455] truncate font-body">{opt.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <label htmlFor="service-request-notes" className="text-xs font-medium text-[#7A6455] block mb-1 font-body">
                {t('Any Specific Request (Optional)')}
              </label>
              <input
                id="service-request-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. please bring bill with card machine"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FFFDF9] text-[#3B2A1E] placeholder:text-[#A8947F] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] font-body"
              />
            </div>

            {errorMsg && (
              <div className="text-xs text-[#C2674A] bg-[#F9EBE6] border border-[#F3D7CE] rounded-xl p-3 font-body">
                {errorMsg}
              </div>
            )}

            <button
              onClick={handleSend}
              disabled={isSubmitting}
              className="w-full py-3 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-xs sm:text-sm flex items-center justify-center gap-2 shadow-warm transition active:scale-[0.98] min-h-[44px]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#EADBC9]" />
                  <span>{t('Alerting Captain...')}</span>
                </>
              ) : (
                <span>{t('Send Alert to Waiter')}</span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
