'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronUp,
  Info,
  Compass,
  PlusCircle,
  MessageSquare,
  Building2,
  Layers,
} from 'lucide-react';

interface MapTreeMenuProps {
  totalCount: number;
  companiesCount: number;
  incubatorsCount: number;
  hubsCount: number;
  showCoastalTour?: boolean;
  onStartCoastalTour: () => void;
  onOpenFeedback: () => void;
  onOpen?: () => void;
}

export const MapTreeMenu: React.FC<MapTreeMenuProps> = ({
  totalCount,
  companiesCount,
  incubatorsCount,
  hubsCount,
  showCoastalTour = true,
  onStartCoastalTour,
  onOpenFeedback,
  onOpen,
}) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const branches: Array<{
    key: string;
    label: string;
    sub: string;
    icon: React.ReactNode;
    href?: string;
    onClick?: () => void;
  }> = [
    {
      key: 'about',
      label: 'About Vizag Map',
      sub: 'Story & methodology',
      icon: <Info className="w-3.5 h-3.5 text-[#3A0F34]" />,
      href: '/about',
    },
    {
      key: 'founders',
      label: 'For Founders',
      sub: 'Verification & FAQ',
      icon: <Building2 className="w-3.5 h-3.5 text-[#3A0F34]" />,
      href: '/for-founders',
    },
    {
      key: 'suggest',
      label: 'Suggest a Startup',
      sub: 'No company email needed',
      icon: <PlusCircle className="w-3.5 h-3.5 text-[#3A0F34]" />,
      href: '/add-startup?suggest=1',
    },
    ...(showCoastalTour
      ? [
          {
            key: 'tour',
            label: 'Coastal Tour',
            sub: 'Guided hub walkthrough',
            icon: <Compass className="w-3.5 h-3.5 text-[#3A0F34]" />,
            onClick: () => {
              setOpen(false);
              onStartCoastalTour();
            },
          },
        ]
      : []),
    {
      key: 'feedback',
      label: 'Feedback',
      sub: 'Share ideas or report issues',
      icon: <MessageSquare className="w-3.5 h-3.5 text-[#EAAA00]" />,
      onClick: () => {
        setOpen(false);
        onOpenFeedback();
      },
    },
  ];

  return (
    <div className="relative inline-flex flex-col items-start">
      {open && (
        <div
          className="fixed inset-0 z-[1090]"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="relative z-[1110] mb-2 w-[268px] sm:w-[290px] bg-white/95 backdrop-blur-xl border border-[#3A0F34]/18 rounded-2xl shadow-[0_14px_40px_rgba(58,15,52,0.2)] p-3 text-[#3A0F34] origin-bottom-left"
            role="menu"
            aria-label="Ecosystem menu"
          >
            {/* Tree Root Header */}
            <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-[#3A0F34]/5 border border-[#3A0F34]/10 mb-2">
              <div className="text-[11px] font-bold text-[#3A0F34]">
                {totalCount} Verified Listings
              </div>
              <div className="text-[9.5px] font-medium text-[#3A0F34]/65">
                {companiesCount} co · {incubatorsCount} inc · {hubsCount} hubs
              </div>
            </div>

            {/* Tree Trunk & Branches */}
            <div className="relative ml-3 pl-4 border-l-2 border-[#3A0F34]/20 space-y-1">
              {branches.map((item, idx) => {
                const isLast = idx === branches.length - 1;
                const rowClass =
                  'group relative flex items-center gap-2.5 w-full px-2.5 py-2 rounded-xl hover:bg-[#3A0F34]/6 transition-colors text-left cursor-pointer';

                const inner = (
                  <>
                    {/* Horizontal branch connector */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-4 top-1/2 -translate-y-1/2 w-3.5 h-[2px] bg-[#3A0F34]/20 ${
                        isLast ? 'after:content-[""] after:absolute after:-left-[2px] after:top-[2px] after:w-[2px] after:h-6 after:bg-white/95' : ''
                      }`}
                    />
                    <span className="w-7 h-7 rounded-lg bg-[#DDE3E8]/70 group-hover:bg-[#EAAA00]/25 border border-[#3A0F34]/10 flex items-center justify-center shrink-0 transition-colors">
                      {item.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-[#3A0F34] leading-tight">
                        {item.label}
                      </span>
                      <span className="block text-[10px] text-[#3A0F34]/60 truncate">
                        {item.sub}
                      </span>
                    </span>
                  </>
                );

                return (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{
                      type: 'spring',
                      stiffness: 450,
                      damping: 30,
                      delay: idx * 0.035,
                    }}
                  >
                    {item.href ? (
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={rowClass}
                        role="menuitem"
                      >
                        {inner}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={item.onClick}
                        className={rowClass}
                        role="menuitem"
                      >
                        {inner}
                      </button>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => {
          onOpen?.();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative z-[1110] inline-flex items-center gap-2 bg-white/95 hover:bg-white backdrop-blur-md border border-[#3A0F34]/18 hover:border-[#3A0F34]/35 text-[#3A0F34] rounded-xl px-3 py-1.5 text-[11px] sm:text-xs font-display font-bold shadow-[0_4px_16px_rgba(58,15,52,0.12)] transition-all duration-200 active:scale-95 cursor-pointer"
      >
        <Layers className="w-3.5 h-3.5 text-[#3A0F34]" />
        <span>Explore · {totalCount}</span>
        <ChevronUp
          className={`w-3.5 h-3.5 text-[#3A0F34]/70 transition-transform duration-200 ${
            open ? 'rotate-180' : 'rotate-0'
          }`}
        />
      </button>
    </div>
  );
};
