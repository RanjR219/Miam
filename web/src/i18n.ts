import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';

export const resources = {
  en: { translation: en },
} as const;

await i18n.use(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  resources,
  // React already escapes text, so i18next doesn't need to.
  interpolation: { escapeValue: false },
});

export default i18n;
