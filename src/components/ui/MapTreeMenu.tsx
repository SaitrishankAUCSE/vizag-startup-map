'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Info,
  Building2,
  PlusCircle,
  MessageSquare,
  Code2,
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
  onOpenDeveloper: () => void;
  onOpen?: () => void;
}

export const MapTreeMenu: React.FC<MapTreeMenuProps> = ({
  totalCount,
  onOpenFeedback,
  onOpenDeveloper,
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

  // 5 radial AssistiveTouch-style circle buttons fanning out in a 90° arc (from straight up to straight right)
  const items: Array<{
    key: string;
    label: string;
    icon: React.ReactNode;
    angleDeg: number;
    href?: string;
    onClick?: () => void;
  }> = [
    {
      key: 'about',
      label: 'About',
      icon: <Info className="w-4 h-4" />,
      angleDeg: -86,
      href: '/about',
    },
    {
      key: 'founders',
      label: 'Founders',
      icon: <Building2 className="w-4 h-4" />,
      angleDeg: -65,
      href: '/for-founders',
    },
    {
      key: 'suggest',
      label: 'Suggest',
      icon: <PlusCircle className="w-4 h-4" />,
      angleDeg: -44,
      href: '/add-startup?suggest=1',
    },
    {
      key: 'feedback',
      label: 'Feedback',
      icon: <MessageSquare className="w-4 h-4" />,
      angleDeg: -23,
      onClick: () => {
        setOpen(false);
        onOpenFeedback();
      },
    },
    {
      key: 'developer',
      label: 'By Trishank',
      icon: <Code2 className="w-4 h-4" />,
      angleDeg: -2,
      onClick: () => {
        setOpen(false);
        onOpenDeveloper();
      },
    },
  ];

  const radius = 132;

  return (
    <div className="relative inline-flex items-center justify-center">
      {open && (
        <div
          className="fixed inset-0 z-[1090] bg-[#3A0F34]/10 backdrop-blur-[1px]"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Radial Circle Buttons */}
      <AnimatePresence>
        {open &&
          items.map((item, idx) => {
            const rad = (item.angleDeg * Math.PI) / 180;
            const x = Math.round(Math.cos(rad) * radius);
            const y = Math.round(Math.sin(rad) * radius);

            const circleClass =
              'group relative w-11 h-11 rounded-full bg-white/95 hover:bg-[#3A0F34] text-[#3A0F34] hover:text-[#EAAA00] border-2 border-[#3A0F34]/20 hover:border-[#EAAA00] shadow-[0_6px_20px_rgba(58,15,52,0.22)] flex items-center justify-center transition-colors duration-200 cursor-pointer';

            const badge = (
              <span className="pointer-events-none absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] border border-[#EAAA00]/40 text-[10px] font-bold whitespace-nowrap shadow-sm">
                {item.label}
              </span>
            );

            return (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, x: 0, y: 0, scale: 0.3 }}
                animate={{ opacity: 1, x, y, scale: 1 }}
                exit={{ opacity: 0, x: 0, y: 0, scale: 0.3 }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 25,
                  delay: idx * 0.035,
                }}
                className="absolute left-0 bottom-0 z-[1110]"
              >
                {item.href ? (
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={circleClass}
                    aria-label={item.label}
                    title={item.label}
                  >
                    {item.icon}
                    {badge}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={item.onClick}
                    className={circleClass}
                    aria-label={item.label}
                    title={item.label}
                  >
                    {item.icon}
                    {badge}
                  </button>
                )}
              </motion.div>
            );
          })}
      </AnimatePresence>

      {/* iPhone AssistiveTouch-style Main Circle Trigger */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        onClick={() => {
          onOpen?.();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open ecosystem navigation menu"
        className="relative z-[1120] w-12 h-12 rounded-full bg-[#3A0F34] hover:bg-[#250a22] text-[#EAAA00] border-2 border-[#EAAA00]/65 shadow-[0_8px_28px_rgba(58,15,52,0.35)] flex items-center justify-center cursor-pointer transition-colors"
      >
        {/* Subtle inner AssistiveTouch ring */}
        <span className="absolute inset-1 rounded-full border border-[#DDE3E8]/20 pointer-events-none" />
        <motion.span
          animate={{ rotate: open ? 90 : 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="flex items-center justify-center"
        >
          {open ? <X className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
        </motion.span>
        {/* Compact count dot */}
        {!open && (
          <span className="absolute -top-1.5 -right-2 px-1.5 py-0.5 rounded-full bg-[#EAAA00] text-[#3A0F34] text-[9px] font-extrabold leading-none shadow-xs border border-[#3A0F34]">
            {totalCount}
          </span>
        )}
      </motion.button>
    </div>
  );
};
