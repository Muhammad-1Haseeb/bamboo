import React, { createContext, useContext, useEffect, useState } from 'react';
import { getRestaurantSettings } from '../lib/api';
import { RestaurantSettings } from '../types/database';
import { INITIAL_SETTINGS } from '../lib/initialData';

interface SettingsContextType {
  settings: RestaurantSettings | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<RestaurantSettings | null>(INITIAL_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = async () => {
    try {
      const data = await getRestaurantSettings();
      setSettings(data);
    } catch (e) {
      console.warn('Failed to load restaurant settings:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, isLoading, refresh }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
