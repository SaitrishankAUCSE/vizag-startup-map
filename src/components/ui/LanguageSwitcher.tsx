'use client';

import React from 'react';
import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/routing';
import { Globe } from 'lucide-react';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const switchTo = (nextLocale: 'en' | 'te') => {
    if (nextLocale === locale) return;
    if (typeof document !== 'undefined') {
      document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
    }
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <div
      className={`inline-flex items-center rounded-full border border-[#3A0F34]/20 bg-white/70 p-0.5 text-[11px] font-bold ${className}`}
      role="group"
      aria-label="Language switcher"
    >
      <Globe className="w-3.5 h-3.5 text-[#3A0F34]/70 ml-1.5 mr-1 shrink-0" aria-hidden="true" />
      <button
        type="button"
        onClick={() => switchTo('en')}
        aria-pressed={locale === 'en'}
        className={`min-h-[30px] px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
          locale === 'en'
            ? 'bg-[#3A0F34] text-[#DDE3E8]'
            : 'text-[#3A0F34] hover:bg-[#3A0F34]/10'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => switchTo('te')}
        aria-pressed={locale === 'te'}
        className={`min-h-[30px] px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
          locale === 'te'
            ? 'bg-[#3A0F34] text-[#DDE3E8]'
            : 'text-[#3A0F34] hover:bg-[#3A0F34]/10'
        }`}
      >
        తెలుగు
      </button>
    </div>
  );
}
