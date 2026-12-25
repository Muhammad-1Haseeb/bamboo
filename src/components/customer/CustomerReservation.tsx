import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Users,
  Home,
  CheckCircle2,
  Sparkles,
  Phone,
  User,
  MessageSquare,
  ArrowRight,
  Info,
} from 'lucide-react';
import { createReservation } from '../../lib/api';
import { useLanguage } from '../../context/LanguageContext';

export const CustomerReservation: React.FC = () => {
  const { t } = useLanguage();

  const [date, setDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [time, setTime] = useState('19:30');
  const [partySize, setPartySize] = useState(4);
  const [seatingType, setSeatingType] = useState<'hut' | 'table' | 'any'>('hut');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState<{
    id: string;
    customerName: string;
    partySize: number;
    date: string;
    time: string;
    seatingType: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerName.trim()) {
      setErrorMsg(t('Please provide your name.'));
      return;
    }
    if (!customerPhone.trim()) {
      setErrorMsg(
        t('Please provide your contact phone number for confirmation.')
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createReservation({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_email: customerEmail.trim() || undefined,
        party_size: partySize,
        reservation_date: date,
        reservation_time: time,
        seating_preference: seatingType,
        special_requests: `[Preference: ${seatingType.toUpperCase()}] ${specialRequests}`.trim(),
      });

      setBookingConfirmed({
        id: res.id.slice(0, 8).toUpperCase(),
        customerName: res.customer_name,
        partySize: res.party_size,
        date: res.reservation_date,
        time: res.reservation_time,
        seatingType,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit reservation. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] py-10 px-4 sm:px-6 lg:px-8 text-[#3B2A1E]">
      <div className="max-w-2xl mx-auto">
        {/* Header Banner */}
        <div className="text-center space-y-3 mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3EBE0] text-[#6B4A32] text-xs font-medium border border-[#E8DCCB]">
            <Sparkles className="w-3.5 h-3.5 text-[#B98A5E]" />
            <span>{t('Authentic Open-Air Dining in Pakistan')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-semibold text-[#3B2A1E]">
            {t('Reserve a Private Bamboo Hut')}
          </h1>
          <p className="text-xs sm:text-sm text-[#7A6455] max-w-lg mx-auto font-body">
            {t('Enjoy evening breezes, hot karahi, and charcoal BBQ in your private bamboo hut. Reserve your spot now.')}
          </p>
        </div>

        {bookingConfirmed ? (
          /* Confirmation Receipt Card */
          <div className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-6 sm:p-8 space-y-6 animate-fade-in">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-[#EDF2E8] text-[#7A8B5C] rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-heading font-semibold text-[#3B2A1E]">
                {t('Reservation Request Received!')}
              </h2>
              <p className="text-xs text-[#7A6455]">
                {t(
                  'Our dining captain will review table availability and send an SMS/call confirmation shortly.')}
              </p>
            </div>

            <div className="bg-[#FAF6F0] rounded-xl p-4 border border-[#E8DCCB] space-y-2.5 text-xs font-body">
              <div className="flex justify-between border-b border-[#E8DCCB]/60 pb-2">
                <span className="text-[#7A6455]">{t('Reference Code')}</span>
                <span className="font-bold text-[#6B4A32] tracking-wider tabular-nums font-mono">
                  BB-RES-{bookingConfirmed.id}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#E8DCCB]/60 pb-2">
                <span className="text-[#7A6455]">{t('Guest Name')}</span>
                <span className="font-medium text-[#3B2A1E]">{bookingConfirmed.customerName}</span>
              </div>
              <div className="flex justify-between border-b border-[#E8DCCB]/60 pb-2">
                <span className="text-[#7A6455]">{t('Party Size')}</span>
                <span className="font-medium text-[#3B2A1E]">
                  {bookingConfirmed.partySize} {t('Guests')}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#E8DCCB]/60 pb-2">
                <span className="text-[#7A6455]">{t('Date & Time')}</span>
                <span className="font-medium text-[#3B2A1E] tabular-nums">
                  {bookingConfirmed.date} at {bookingConfirmed.time}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#7A6455]">{t('Preference')}</span>
                <span className="font-medium text-[#3B2A1E] capitalize">
                  {bookingConfirmed.seatingType === 'hut'
                    ? t('Bamboo Hut')
                    : bookingConfirmed.seatingType === 'table'
                    ? t('Open Terrace Table')
                    : t('Any Available Seating')}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/"
                className="flex-1 py-3 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium text-center shadow-warm min-h-[44px] flex items-center justify-center transition"
              >
                {t('Explore Food Menu')}
              </Link>
              <button
                type="button"
                onClick={() => setBookingConfirmed(null)}
                className="flex-1 py-3 px-4 rounded-full bg-[#F3EBE0] hover:bg-[#EADBC9] text-[#3B2A1E] text-xs font-medium text-center min-h-[44px] transition"
              >
                {t('Book Another Date')}
              </button>
            </div>
          </div>
        ) : (
          /* Reservation Form */
          <form
            onSubmit={handleSubmit}
            className="bg-[#FFFDF9] rounded-2xl border border-[#E8DCCB] shadow-warm p-6 sm:p-8 space-y-6"
          >
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-[#F9EBE6] border border-[#C2674A]/30 text-[#C2674A] text-xs flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Step 1: Party Size */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider">
                {t('1. How many guests?')}
              </label>
              <div className="flex flex-wrap gap-2">
                {[2, 4, 6, 8, 10, 12, 16].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setPartySize(size)}
                    className={`px-4 py-2 rounded-full text-xs font-medium transition min-h-[38px] tabular-nums ${
                      partySize === size
                        ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm'
                        : 'bg-[#F3EBE0] text-[#7A6455] hover:bg-[#EADBC9]'
                    }`}
                  >
                    {size} {t('Guests')}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Date & Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#7A6455]">
                  {t('Dining Date')}
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#7A6455]">
                  {t('Arrival Time')}
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                  <select
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  >
                    <option value="13:00">1:00 PM (Lunch)</option>
                    <option value="14:00">2:00 PM (Lunch)</option>
                    <option value="17:00">5:00 PM (Sunset Chai)</option>
                    <option value="18:30">6:30 PM (Evening Dinner)</option>
                    <option value="19:30">7:30 PM (Dinner Rush)</option>
                    <option value="20:30">8:30 PM (Prime Dinner)</option>
                    <option value="21:30">9:30 PM (Night Breeze)</option>
                    <option value="22:30">10:30 PM (Late Night Dining)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Step 3: Seating Preference */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider">
                {t('2. Seating Preference')}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setSeatingType('hut')}
                  className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                    seatingType === 'hut'
                      ? 'border-[#6B4A32] bg-[#F3EBE0]/70 text-[#3B2A1E] shadow-sm'
                      : 'border-[#E8DCCB] bg-[#FFFDF9] text-[#7A6455] hover:bg-[#FAF6F0]'
                  }`}
                >
                  <Home className="w-5 h-5 text-[#6B4A32] mb-1.5" />
                  <div>
                    <div className="font-semibold text-xs text-[#3B2A1E]">
                      {t('Private Bamboo Hut')}
                    </div>
                    <div className="text-[11px] text-[#7A6455] mt-0.5">
                      {t('Charpoy / Takht seating')}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSeatingType('table')}
                  className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                    seatingType === 'table'
                      ? 'border-[#6B4A32] bg-[#F3EBE0]/70 text-[#3B2A1E] shadow-sm'
                      : 'border-[#E8DCCB] bg-[#FFFDF9] text-[#7A6455] hover:bg-[#FAF6F0]'
                  }`}
                >
                  <Users className="w-5 h-5 text-[#B98A5E] mb-1.5" />
                  <div>
                    <div className="font-semibold text-xs text-[#3B2A1E]">
                      {t('Garden Table')}
                    </div>
                    <div className="text-[11px] text-[#7A6455] mt-0.5">
                      {t('Standard dining chairs')}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSeatingType('any')}
                  className={`p-3.5 rounded-xl border text-left transition flex flex-col justify-between ${
                    seatingType === 'any'
                      ? 'border-[#6B4A32] bg-[#F3EBE0]/70 text-[#3B2A1E] shadow-sm'
                      : 'border-[#E8DCCB] bg-[#FFFDF9] text-[#7A6455] hover:bg-[#FAF6F0]'
                  }`}
                >
                  <Sparkles className="w-5 h-5 text-[#7A8B5C] mb-1.5" />
                  <div>
                    <div className="font-semibold text-xs text-[#3B2A1E]">
                      {t('First Available')}
                    </div>
                    <div className="text-[11px] text-[#7A6455] mt-0.5">
                      {t('Fastest seating option')}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Step 4: Contact Information */}
            <div className="space-y-3 pt-2 border-t border-[#E8DCCB]/60">
              <label className="block text-xs font-semibold text-[#3B2A1E] uppercase tracking-wider">
                {t('3. Contact Information')}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#7A6455]">
                    {t('Full Name *')}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Tariq Mehmood"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#7A6455]">
                    {t('WhatsApp / Mobile Phone *')}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      placeholder="0300-1234567"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#7A6455]">
                  {t('Special Requests / Occasion (Optional)')}
                </label>
                <div className="relative">
                  <MessageSquare className="w-4 h-4 text-[#A8947F] absolute left-3 top-3" />
                  <textarea
                    rows={2}
                    placeholder={t('e.g. Birthday decoration, seating preference')}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-xs text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 px-6 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-xs sm:text-sm flex items-center justify-center gap-2 shadow-warm min-h-[46px] transition active:scale-[0.98] disabled:opacity-50"
            >
              <span>{isSubmitting ? t('Sending Request...') : t('Confirm Reservation Request')}</span>
              <ArrowRight className="w-4 h-4 text-[#EADBC9]" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
