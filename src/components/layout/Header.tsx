'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Logo } from '@/components/ui/Logo';
import { Menu, Search, X, ChevronDown } from 'lucide-react';
import { LiquidNavbar, VizagNavIcons } from '@/components/ui/liquid-glass-navbar';
import { CartoonButton } from '@/components/ui/cartoon-button';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { FEATURES } from '@/config/features';

interface HeaderProps {
  onSearchClick?: () => void;
  onExploreClick?: () => void;
  onGridClick?: () => void;
  onJobsClick?: () => void;
  className?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onSearchClick,
  className = '',
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const t = useTranslations('nav');

  const navItems = [
    { label: t('map'), href: '/', icon: VizagNavIcons.map, fx: 'spin' as const },
    { label: t('grid'), href: '/grid', icon: VizagNavIcons.grid, fx: 'pop' as const },
    { label: t('jobs'), href: '/jobs', icon: VizagNavIcons.jobs, fx: 'drop' as const },
    ...(FEATURES.events
      ? [{ label: t('events'), href: '/events', icon: VizagNavIcons.about, fx: 'glow' as const }]
      : []),
    { label: t('news'), href: '/news', icon: VizagNavIcons.news, fx: 'wave' as const },
    { label: t('about'), href: '/about', icon: VizagNavIcons.about, fx: 'glow' as const },
  ];

  return (
    <header
      className={`w-full h-14 bg-[#DDE3E8]/95 backdrop-blur-md border-b border-[#3A0F34]/[0.14] px-4 lg:px-7 flex items-center justify-between select-none z-30 shrink-0 ${className}`}
    >
      {/* Left: Hamburger + Logo + Creator Attribution */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation menu"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-sm hover:bg-[#3A0F34]/[0.08] text-[#3A0F34] cursor-pointer lg:hidden"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <Logo variant="dark" size="sm" />

        <div className="hidden 2xl:flex items-center gap-1.5 pl-3 border-l border-[#3A0F34]/20 text-[11px] text-[#3A0F34]/70">
          <span>{t('developedBy')}</span>
          <Link
            href="/about"
            className="font-display font-extrabold text-[#3A0F34] hover:opacity-75 transition-opacity flex items-center gap-1"
            title="Conceived & developed by Venkata Sai Trishank Kamma (AU CSE)"
          >
            <span>Venkata Sai Trishank Kamma</span>
          </Link>
        </div>
      </div>

      {/* Right on Desktop */}
      <nav className="hidden lg:flex items-center gap-3" aria-label="Main navigation">
        <LiquidNavbar items={navItems} tone="silver" className="hidden lg:inline-flex" />

        {/* More Menu (Pricing, About, Data & Trust) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            className="min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider text-[#3A0F34] hover:bg-[#3A0F34]/10 flex items-center gap-1 cursor-pointer"
          >
            <span>{t('more')}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {moreOpen && (
            <div
              className="absolute right-0 mt-2 w-48 rounded-2xl bg-[#DDE3E8] border border-[#3A0F34]/20 shadow-xl py-1.5 z-50"
              onMouseLeave={() => setMoreOpen(false)}
            >
              {FEATURES.boostAndProPayments && (
                <Link
                  href="/pricing"
                  onClick={() => setMoreOpen(false)}
                  className="block px-4 py-2 text-xs font-bold text-[#3A0F34] hover:bg-[#EAAA00]/30"
                >
                  {t('pricing')}
                </Link>
              )}
              <Link
                href="/for-founders"
                onClick={() => setMoreOpen(false)}
                className="block px-4 py-2 text-xs font-bold text-[#3A0F34] hover:bg-[#EAAA00]/30"
              >
                For founders
              </Link>
              <Link
                href="/data-and-trust"
                onClick={() => setMoreOpen(false)}
                className="block px-4 py-2 text-xs font-bold text-[#3A0F34] hover:bg-[#EAAA00]/30"
              >
                {t('dataAndTrust')}
              </Link>
            </div>
          )}
        </div>

        {FEATURES.teluguToggle && <LanguageSwitcher />}

        {onSearchClick && (
          <button
            type="button"
            onClick={onSearchClick}
            aria-label="Search ecosystem"
            className="p-2 rounded-full hover:bg-[#3A0F34]/[0.08] text-[#3A0F34] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        )}

        <CartoonButton
          label={t('addStartup')}
          variant="marigold"
          size="sm"
          href="/add-startup"
        />
      </nav>

      {/* Mobile Actions Right */}
      <div className="flex lg:hidden items-center gap-2">
        {FEATURES.teluguToggle && <LanguageSwitcher />}
        <Link
          href="/add-startup"
          className="min-h-[36px] flex items-center px-3 py-1 rounded-full border border-[#3A0F34] font-sans text-[10px] font-bold uppercase tracking-wider text-[#3A0F34]"
        >
          ADD
        </Link>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="absolute top-14 left-0 w-full bg-[#DDE3E8] border-b border-[#3A0F34]/20 p-5 flex flex-col gap-2 shadow-xl z-50 lg:hidden">
          {[
            { href: '/', label: t('map') },
            { href: '/grid', label: t('grid') },
            { href: '/jobs', label: t('jobs') },
            ...(FEATURES.events ? [{ href: '/events', label: t('events') }] : []),
            { href: '/news', label: t('news') },
            ...(FEATURES.boostAndProPayments ? [{ href: '/pricing', label: t('pricing') }] : []),
            { href: '/about', label: t('about') },
            { href: '/data-and-trust', label: t('dataAndTrust') },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className="min-h-[44px] flex items-center font-display font-bold text-sm tracking-wider text-[#3A0F34] uppercase"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#3A0F34]/15 flex flex-col gap-3">
            <Link
              href="/submit"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full min-h-[44px] flex items-center justify-center rounded-full bg-[#EAAA00] text-[#3A0F34] font-bold text-xs uppercase tracking-wider"
            >
              {t('addStartup')}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
