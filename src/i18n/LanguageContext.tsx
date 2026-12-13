import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  type AppLanguage,
  type LanguagePreference,
  type Translations,
  TRANSLATIONS,
  getSavedLanguagePreference,
  resolveEffectiveLanguage,
  saveLanguagePreference,
} from './translations';

interface LanguageContextValue {
  preference: LanguagePreference;
  language: AppLanguage;
  t: Translations;
  setPreference: (pref: LanguagePreference) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preference, setPreferenceState] = useState<LanguagePreference>(() =>
    getSavedLanguagePreference()
  );

  const language = useMemo(() => resolveEffectiveLanguage(preference), [preference]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setPreference = useCallback((pref: LanguagePreference) => {
    saveLanguagePreference(pref);
    setPreferenceState(pref);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      preference,
      language,
      t: TRANSLATIONS[language],
      setPreference,
    }),
    [language, preference, setPreference]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    const lang = resolveEffectiveLanguage(getSavedLanguagePreference());
    return {
      preference: 'auto',
      language: lang,
      t: TRANSLATIONS[lang],
      setPreference: () => {},
    };
  }
  return ctx;
}
