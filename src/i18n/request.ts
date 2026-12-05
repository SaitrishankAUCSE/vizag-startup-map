import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';
import enMessages from '../../messages/en.json';

function getNestedValue(obj: Record<string, any>, path: string): string | undefined {
  return path.split('.').reduce<any>((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
}

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as 'en' | 'te')) {
    locale = routing.defaultLocale;
  }

  const messages =
    locale === 'te'
      ? (await import('../../messages/te.json')).default
      : enMessages;

  return {
    locale,
    messages,
    onError(error) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[i18n] Translation notice:', error.message);
      }
    },
    getMessageFallback({ namespace, key }) {
      const fullKey = namespace ? `${namespace}.${key}` : key;
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[i18n] Missing translation for "${fullKey}" in "${locale}", falling back to English.`);
      }
      return getNestedValue(enMessages as Record<string, any>, fullKey) || fullKey;
    },
  };
});
