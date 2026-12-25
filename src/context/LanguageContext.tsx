import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en';

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  isUrdu: boolean;
  t: (en: string, ur?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang] = useState<Language>('en');

  useEffect(() => {
    try {
      localStorage.setItem('bamboo_lang', 'en');
      document.documentElement.setAttribute('dir', 'ltr');
      document.documentElement.lang = 'en';
    } catch (e) {
      console.warn('Language persistence error:', e);
    }
  }, []);

  const toggleLang = () => {};
  const setLang = () => {};

  const t = (en: string, _ur?: string): string => en;

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        isUrdu: false,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}