'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Logo } from '@/components/ui/Logo';
import { NewsletterSignupInline } from '@/components/ui/NewsletterSignupInline';
import { VizagFooterHorizon } from '@/components/ui/VizagCoastAnimations';
import { FEATURES } from '@/config/features';

export const Footer: React.FC = () => {
  const t = useTranslations('footer');

  const links = [
    ...(FEATURES.events ? [{ label: t('events'), href: '/events' }] : []),
    { label: t('about'), href: '/about' },
    { label: 'For founders', href: '/for-founders' },
    { label: t('dataAndTrust'), href: '/data-and-trust' },
    { label: t('submit'), href: '/add-startup' },
    { label: t('privacy'), href: '/privacy' },
    { label: t('terms'), href: '/terms' },
  ];

  return (
    <footer className="relative w-full overflow-x-clip bg-[#3A0F34] text-[#DDE3E8] pb-10 sm:pb-12 pt-3 sm:pt-4 px-4 sm:px-6 lg:px-12 select-none mt-8 sm:mt-10">
      <div className="-mx-4 sm:-mx-6 lg:-mx-12 mb-5 sm:mb-6">
        <VizagFooterHorizon />
      </div>
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-8">
        <div className="flex flex-col gap-2">
          <Logo variant="light" size="md" />
          <p className="font-sans text-xs text-[#DDE3E8]/70 tracking-wide mt-1">
            {t('madeIn')}
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:gap-5 lg:gap-7" aria-label="Footer navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="min-h-[44px] inline-flex items-center font-sans text-xs font-semibold uppercase tracking-[0.16em] text-[#DDE3E8]/85 hover:text-[#EAAA00] transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      {FEATURES.newsletter && (
        <div className="max-w-7xl mx-auto mt-8">
          <NewsletterSignupInline variant="dark" className="max-w-xl" />
        </div>
      )}

      <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-[#DDE3E8]/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#DDE3E8]/60">
        <span>
          &copy; {new Date().getFullYear()} Vizag Startup Map. Conceived &amp; Developed by{' '}
          <a
            href="https://linkedin.com/in/saitrishank"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#EAAA00] hover:underline font-cursive text-base font-bold ml-1 inline-block"
          >
            Trishank Kamma
          </a>
        </span>
        <span>{t('attribution')}</span>
      </div>
    </footer>
  );
};
