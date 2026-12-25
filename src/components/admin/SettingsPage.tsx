import React, { useEffect, useState } from 'react';
import { Settings, Save, CheckCircle2, AlertTriangle, Power } from 'lucide-react';
import { getRestaurantSettings, updateRestaurantSettings } from '../../lib/api';
import { RestaurantSettings } from '../../types/database';
import { useAuth } from '../../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { role } = useAuth();
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    getRestaurantSettings().then((data) => setSettings(data));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const updated = await updateRestaurantSettings(settings);
      setSettings(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (!settings) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center text-xs text-[#A8947F]">
        Loading restaurant settings...
      </div>
    );
  }

  const isReadOnly = role !== 'admin';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold font-heading text-[#3B2A1E]">
            Restaurant Configuration
          </h2>
          <p className="text-xs text-[#7A6455] mt-0.5">
            Tax rates, service charges, currency, operating hours, and kitchen order switch.
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#EDF2E8] border border-[#7A8B5C]/30 text-[#5E7242] rounded-full text-xs font-medium animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-[#7A8B5C]" />
            <span>Settings Saved!</span>
          </div>
        )}
      </div>

      {isReadOnly && (
        <div className="p-4 rounded-2xl bg-[#FDF4DC] border border-[#D9A441]/40 text-[#B88319] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#D9A441] shrink-0" />
          <span>You are viewing in staff read-only mode. Switch to Owner (Admin) role to edit settings.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Master Ordering Switch */}
        <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border border-[#E8DCCB] shadow-warm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                  settings.is_ordering_enabled
                    ? 'bg-[#EDF2E8] text-[#7A8B5C]'
                    : 'bg-[#F9EBE6] text-[#C2674A]'
                }`}
              >
                <Power className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold font-heading text-[#3B2A1E]">
                  Kitchen Live Ordering Switch
                </h3>
                <p className="text-xs text-[#7A6455]">
                  {settings.is_ordering_enabled
                    ? 'Customers can scan QR and place orders from their huts'
                    : 'Ordering is temporarily paused for all huts (e.g. kitchen full / closed)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isReadOnly}
              onClick={() =>
                setSettings({ ...settings, is_ordering_enabled: !settings.is_ordering_enabled })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                settings.is_ordering_enabled ? 'bg-[#7A8B5C]' : 'bg-[#E8DCCB]'
              }`}
              role="switch"
              aria-checked={settings.is_ordering_enabled}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-warm ring-0 transition duration-200 ease-in-out ${
                  settings.is_ordering_enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* General Details */}
        <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border border-[#E8DCCB] shadow-warm space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A6455] pb-2 border-b border-[#E8DCCB]">
            Brand &amp; Restaurant Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-medium text-[#7A6455] block mb-1">
                Restaurant Name (English)
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={settings.restaurant_name}
                onChange={(e) => setSettings({ ...settings, restaurant_name: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
              />
            </div>

            <div>
              <label className="font-medium text-[#7A6455] block mb-1">
                Restaurant Name (Urdu)
              </label>
              <input
                type="text"
                disabled={isReadOnly}
                value={settings.restaurant_name_ur}
                onChange={(e) => setSettings({ ...settings, restaurant_name_ur: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
              />
            </div>

            <div>
              <label className="font-medium text-[#7A6455] block mb-1">Contact Phone</label>
              <input
                type="text"
                disabled={isReadOnly}
                value={settings.contact_phone || ''}
                onChange={(e) => setSettings({ ...settings, contact_phone: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
              />
            </div>

            <div>
              <label className="font-medium text-[#7A6455] block mb-1">Lawn &amp; Hut Location</label>
              <input
                type="text"
                disabled={isReadOnly}
                value={settings.address || ''}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] focus:outline-none focus:ring-2 focus:ring-[#6B4A32]"
              />
            </div>
          </div>
        </div>

        {/* Taxes & Charges */}
        <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border border-[#E8DCCB] shadow-warm space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A6455] pb-2 border-b border-[#E8DCCB]">
            Taxes, Service Charges &amp; Currency
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="font-medium text-[#7A6455] block mb-1">
                Provincial Sales Tax (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  disabled={isReadOnly}
                  value={settings.tax_percentage}
                  onChange={(e) =>
                    setSettings({ ...settings, tax_percentage: Number(e.target.value) })
                  }
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] tabular-nums font-medium"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8947F] font-medium">
                  %
                </span>
              </div>
              <span className="text-[10px] text-[#A8947F] mt-0.5 block">Default 16% PRA</span>
            </div>

            <div>
              <label className="font-medium text-[#7A6455] block mb-1">
                Hut Service Charge (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  disabled={isReadOnly}
                  value={settings.service_charge_percentage}
                  onChange={(e) =>
                    setSettings({ ...settings, service_charge_percentage: Number(e.target.value) })
                  }
                  className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] tabular-nums font-medium"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8947F] font-medium">
                  %
                </span>
              </div>
              <span className="text-[10px] text-[#A8947F] mt-0.5 block">Default 5%</span>
            </div>

            <div>
              <label className="font-medium text-[#7A6455] block mb-1">Currency Code</label>
              <input
                type="text"
                disabled
                value={`${settings.currency} (${settings.currency_symbol})`}
                className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#F3EBE0] text-[#7A6455] cursor-not-allowed tabular-nums font-medium"
              />
            </div>
          </div>
        </div>

        {/* Operating Hours */}
        <div className="bg-[#FFFDF9] rounded-2xl p-5 sm:p-6 border border-[#E8DCCB] shadow-warm space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A6455] pb-2 border-b border-[#E8DCCB]">
            Open-Air Dining Operating Hours
          </h3>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-medium text-[#7A6455] block mb-1">Opening Time</label>
              <input
                type="text"
                disabled={isReadOnly}
                value={settings.opening_time}
                onChange={(e) => setSettings({ ...settings, opening_time: e.target.value })}
                placeholder="12:00 PM"
                className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] tabular-nums"
              />
            </div>
            <div>
              <label className="font-medium text-[#7A6455] block mb-1">Closing Time</label>
              <input
                type="text"
                disabled={isReadOnly}
                value={settings.closing_time}
                onChange={(e) => setSettings({ ...settings, closing_time: e.target.value })}
                placeholder="01:00 AM"
                className="w-full p-2.5 rounded-xl border border-[#E8DCCB] bg-[#FAF6F0] text-[#3B2A1E] tabular-nums"
              />
            </div>
          </div>
        </div>

        {!isReadOnly && (
          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-3.5 px-4 rounded-full bg-[#6B4A32] hover:bg-[#5A3D29] text-[#FFFDF9] font-medium text-sm flex items-center justify-center gap-2 shadow-warm min-h-[44px] transition"
          >
            <Save className="w-4 h-4 text-[#FFFDF9]" />
            <span>{isSaving ? 'Saving Changes...' : 'Save Settings'}</span>
          </button>
        )}
      </form>
    </div>
  );
};
