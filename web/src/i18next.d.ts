import 'i18next';
import type { resources } from './i18n.ts';

// Tells TypeScript which keys exist, so t('appNmae') is a compile error.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: (typeof resources)['en'];
  }
}
