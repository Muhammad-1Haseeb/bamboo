import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Loader2, AlertCircle, Clock, CheckCircle2, Hash, Phone } from 'lucide-react';
import { getOrderByToken, getOrderByNumberAndPhone } from '../../lib/api';

const LAST_ORDER_TOKEN_KEY = 'bamboo_last_order_token';
const LAST_ORDER_NUMBER_KEY = 'bamboo_last_order_number';

export function saveLastOrderToken(token: string, orderNumber?: number): void {
  try {
    localStorage.setItem(LAST_ORDER_TOKEN_KEY, token);
    if (orderNumber !== undefined) {
      localStorage.setItem(LAST_ORDER_NUMBER_KEY, String(orderNumber));
    }
  } catch {
    // ignore storage errors
  }
}

function readLastOrderToken(): { token: string | null; number: string | null } {
  try {
    return {
      token: localStorage.getItem(LAST_ORDER_TOKEN_KEY),
      number: localStorage.getItem(LAST_ORDER_NUMBER_KEY),
    };
  } catch {
    return { token: null, number: null };
  }
}

function extractToken(input: string): string {
  const trimmed = input.trim();
  // Accept a full tracking URL and pull the token from the path.
  const match = trimmed.match(/\/order\/([A-Za-z0-9_-]+)/);
  if (match) return match[1];
  // Accept "token: xxx" style.
  const kv = trimmed.match(/(?:token|key|id)\s*[:=]\s*([A-Za-z0-9_-]+)/i);
  if (kv) return kv[1];
  return trimmed;
}

export const TrackOrder: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'key' | 'number'>('key');
  const [input, setInput] = useState('');
  const [orderNumberInput, setOrderNumberInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<{ token: string | null; number: string | null }>({ token: null, number: null });

  useEffect(() => {
    setLast(readLastOrderToken());
  }, []);

  const handleTrack = async (tokenOverride?: string) => {
    const raw = tokenOverride || input;
    const token = extractToken(raw);
    if (!token) {
      setError('Please enter your order tracking key.');
      return;
    }
    setIsChecking(true);
    setError(null);
    try {
      const data = await getOrderByToken(token);
      if (!data || !data.order) {
        setError('Order not found. Please check the tracking key and try again.');
      } else {
        navigate(`/order/${token}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to look up order');
    } finally {
      setIsChecking(false);
    }
  };

  const handleTrackByNumber = async () => {
    const num = parseInt(orderNumberInput.trim(), 10);
    if (!num || isNaN(num)) {
      setError('Please enter a valid order number.');
      return;
    }
    if (!phoneInput.trim()) {
      setError('Please enter the phone number used for the order.');
      return;
    }
    setIsChecking(true);
    setError(null);
    try {
      const data = await getOrderByNumberAndPhone(num, phoneInput.trim());
      if (!data || !data.order) {
        setError('Order not found. Check your order number and phone.');
      } else {
        navigate(`/order/${data.order.order_token}`);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to look up order');
    } finally {
      setIsChecking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleTrack();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#FFFDF9] rounded-2xl p-6 sm:p-8 shadow-warm border border-[#E8DCCB] space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#6B4A32] text-[#FFFDF9] flex items-center justify-center mx-auto text-xl">
            🎋
          </div>
          <h1 className="text-xl font-heading font-semibold text-[#3B2A1E]">Track Your Order</h1>
                      <p className="text-xs text-[#7A6455] font-body leading-relaxed">
            Enter your order tracking key (the long code shown on your order tracker page) or paste the full tracking link. You can also tap Your last order below if you ordered on this device.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#F3EBE0] rounded-full p-1 text-[11px] font-medium">
          <button
            onClick={() => { setMode('key'); setError(null); }}
            className={`flex-1 py-1.5 rounded-full transition ${mode === 'key' ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm' : 'text-[#7A6455] hover:text-[#3B2A1E]'}`}
          >
            By tracking key
          </button>
          <button
            onClick={() => { setMode('number'); setError(null); }}
            className={`flex-1 py-1.5 rounded-full transition ${mode === 'number' ? 'bg-[#6B4A32] text-[#FFFDF9] shadow-warm' : 'text-[#7A6455] hover:text-[#3B2A1E]'}`}
          >
            By order number
          </button>
        </div>

        {mode === 'key' ? (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-[#7A6455]">Tracking Key</label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="e.g. a1b2c3d4... or paste full link"
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] font-body"
                />
              </div>
              <button
                onClick={() => handleTrack()}
                disabled={isChecking}
                className="px-4 py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px] disabled:opacity-50 flex items-center gap-1.5"
              >
                {isChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{isChecking ? 'Checking...' : 'Track'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[11px] text-[#7A6455] font-body leading-relaxed">
              Enter your order number (shown on your receipt or by staff) plus the phone number you used when ordering.
            </p>
            <div className="relative">
              <Hash className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderNumberInput}
                onChange={(e) => setOrderNumberInput(e.target.value)}
                placeholder="Order number, e.g. 101"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] font-body"
              />
            </div>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#A8947F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Phone number used for the order"
                className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32] font-body"
              />
            </div>
            <button
              onClick={handleTrackByNumber}
              disabled={isChecking}
              className="w-full py-2.5 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] text-xs font-medium shadow-warm transition min-h-[40px] disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {isChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span>{isChecking ? 'Checking...' : 'Track'}</span>
            </button>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-[#F9EBE6] border border-[#C2674A]/30 text-[#C2674A] flex items-start gap-2 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {last.token && (
          <div className="pt-3 border-t border-[#E8DCCB] space-y-2">
            <p className="text-[11px] font-medium text-[#7A6455] uppercase tracking-wider">Your last order</p>
            <button
              onClick={() => handleTrack(last.token!)}
              className="w-full flex items-center justify-between p-3 rounded-xl bg-[#F3EBE0] hover:bg-[#EADBC9] transition text-left"
            >
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#B98A5E]" />
                <div>
                  <span className="text-xs font-semibold text-[#3B2A1E] block">
                    Order {last.number ? `#${last.number}` : ''}
                  </span>
                  <span className="text-[11px] text-[#7A6455] font-body">Tap to reopen live tracker</span>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-[#7A8B5C]" />
            </button>
          </div>
        )}

        <div className="pt-2 text-center">
          <Link to="/" className="text-xs text-[#7A6455] hover:text-[#3B2A1E] font-medium transition">
            ← Back to Menu
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TrackOrder;